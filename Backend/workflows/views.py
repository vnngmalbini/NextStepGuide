from datetime import timedelta
from django.http import FileResponse
from django.db import transaction, IntegrityError
from django.db.models import Q, Count, OuterRef, Subquery, DateTimeField, Value, F
from django.db.models.functions import Coalesce
from datetime import datetime, timezone as dt_timezone
from django.utils import timezone
from django.utils.dateparse import parse_datetime
from rest_framework import viewsets, mixins, serializers
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from accounts.models import User
from common.permissions import IsAdmin
from .models import Conversation, ConversationRead, ExpertPresence, FormSponsorship, Activity, PurchaseEvidenceArchive
from .serializers import ConversationSerializer, MessageSerializer, FormSponsorshipSerializer, ActivitySerializer
from .services import route, add_message, record, alert, SPECIALTIES

def text(data, key, limit=10000):
    value = data.get(key, '')
    if not isinstance(value, str): raise ValidationError({key: 'Enter text.'})
    value = value.strip()
    if not value or len(value) > limit:
        raise ValidationError({key: f'Required; maximum {limit} characters.'})
    return value

def trusted(user):
    return user.role == 'admin' or (user.role == 'counselor' and user.is_staff and user.is_active)

class ConversationViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    serializer_class = ConversationSerializer
    def get_throttles(self):
        self.throttle_scope = 'support_request' if self.action == 'create' else None
        return [ScopedRateThrottle()] if self.throttle_scope else []
    def get_queryset(self):
        u = self.request.user
        last_read = ConversationRead.objects.filter(conversation=OuterRef('pk'), user=u).values('read_at')[:1]
        qs = Conversation.objects.select_related('expert__counselor_profile').annotate(
            last_read=Coalesce(Subquery(last_read, output_field=DateTimeField()), Value(datetime(1970, 1, 1, tzinfo=dt_timezone.utc))),
        ).annotate(unread_count=Count('messages', filter=Q(messages__created_at__gt=F('last_read')) & (Q(messages__sender__isnull=True) | ~Q(messages__sender=u)))).order_by('-updated_at', 'id')
        if u.role == 'admin': return qs
        return qs.filter(Q(owner=u) | Q(expert=u))

    def create(self, request):
        kind = request.data.get('kind', 'career')
        if kind not in SPECIALTIES: raise ValidationError({'kind': 'Choose a supported specialty.'})
        appointment = request.data.get('appointment')
        if appointment:
            try: appointment = parse_datetime(str(appointment))
            except (ValueError, TypeError): appointment = None
            if not appointment or timezone.is_naive(appointment) or appointment <= timezone.now():
                raise ValidationError({'appointment': 'Choose a future time including timezone.'})
        c = route(request.user, kind, text(request.data, 'subject', 200), text(request.data, 'body'), appointment)
        return Response(self.get_serializer(c).data, status=201)

    @action(detail=False, methods=['get'])
    def availability(self, request):
        qs = ExpertPresence.objects.filter(available_until__gt=timezone.now(), user__is_active=True, user__is_staff=True, user__role='counselor').exclude(user__expert_conversations__status='assigned')
        counts = dict(qs.values('specialty').annotate(total=Count('pk')).values_list('specialty','total'))
        return Response({k: counts.get(k, 0) for k in SPECIALTIES})

    @action(detail=False, methods=['post'])
    def presence(self, request):
        if not trusted(request.user): raise PermissionDenied('Staff approval is required to offer expert support.')
        kind = request.data.get('specialty', 'career')
        if kind not in SPECIALTIES: raise ValidationError('Unknown specialty.')
        until = timezone.now() + timedelta(minutes=2) if request.data.get('available') is True else timezone.now()
        ExpertPresence.objects.update_or_create(user=request.user, defaults={'specialty': kind, 'available_until': until})
        return Response({'available_until': until})

    @action(detail=False, methods=['get'])
    def queue(self, request):
        if not trusted(request.user): raise PermissionDenied()
        qs = Conversation.objects.filter(status='pending').exclude(kind='sponsorship').order_by('created_at', 'id')
        if request.user.role != 'admin':
            specialty = ExpertPresence.objects.filter(user=request.user).values_list('specialty', flat=True).first()
            qs = qs.filter(kind=specialty)
        page = self.paginate_queryset(qs)
        return self.get_paginated_response(self.get_serializer(page, many=True).data)

    @action(detail=True, methods=['post'])
    def assign(self, request, pk=None):
        if not trusted(request.user): raise PermissionDenied()
        pk = serializers.UUIDField().run_validation(pk)
        with transaction.atomic():
            c = Conversation.objects.select_for_update().filter(pk=pk, status='pending').exclude(kind='sponsorship').first()
            if not c: raise ValidationError('Request is already assigned or closed.')
            expert = request.user
            if request.user.role == 'admin' and request.data.get('expert'):
                expert_id = serializers.UUIDField().run_validation(request.data['expert'])
                expert = User.objects.filter(pk=expert_id, role='counselor', is_staff=True, is_active=True).first()
                if not expert: raise ValidationError('Choose an approved expert.')
            if request.user.role != 'admin' and not ExpertPresence.objects.filter(user=expert, specialty=c.kind).exists():
                raise PermissionDenied('Specialty does not match.')
            c.expert = expert; c.status = 'assigned'; c.save()
            add_message(c, 'A human expert has accepted your request. They will reply here.')
            record('assignment', 'Human support request assigned', c)
        return Response(self.get_serializer(c).data)

    @action(detail=True, methods=['get', 'post'])
    def messages(self, request, pk=None):
        c = self.get_object()
        if request.method == 'POST':
            if c.status == 'resolved': raise ValidationError('This conversation is resolved. Create a new request for further help.')
            with transaction.atomic():
                m = add_message(c, text(request.data, 'body'), request.user)
            return Response(MessageSerializer(m).data, status=201)
        qs = c.messages.select_related('sender', 'conversation').order_by('-created_at', '-id')
        page = self.paginate_queryset(qs)
        return self.get_paginated_response(MessageSerializer(page, many=True).data)

    @action(detail=True, methods=['post'])
    def read(self, request, pk=None):
        c = self.get_object()
        ConversationRead.objects.update_or_create(conversation=c, user=request.user, defaults={'read_at': timezone.now()})
        return Response({'ok': True})

    @action(detail=True, methods=['post'])
    def resolve(self, request, pk=None):
        c = self.get_object()
        if not trusted(request.user) or (request.user.role != 'admin' and c.expert_id != request.user.pk): raise PermissionDenied()
        c.status = 'resolved'; c.save()
        add_message(c, 'This request has been resolved by the support team.')
        record('resolution', 'Support request resolved', c)
        return Response(self.get_serializer(c).data)

class FormSponsorshipViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, mixins.CreateModelMixin, viewsets.GenericViewSet):
    serializer_class = FormSponsorshipSerializer
    def get_queryset(self):
        u = self.request.user
        qs = FormSponsorship.objects.select_related('form__institution')
        if u.role == 'admin': return qs
        if u.role == 'donor': return qs.filter(Q(status='pending') | Q(sponsor=u))
        return qs.filter(applicant=u)
    def perform_create(self, serializer):
        if self.request.user.role != 'youth': raise PermissionDenied('Only applicants can request a form.')
        text(self.request.data, 'supporting_information'); text(self.request.data, 'contact_details')
        try:
            with transaction.atomic():
                obj = serializer.save(applicant=self.request.user)
                obj.conversation = Conversation.objects.create(owner=self.request.user, kind='sponsorship', subject=f'Sponsorship: {obj.form.title}')
                obj.save(update_fields=['conversation'])
                add_message(obj.conversation, 'Your school form sponsorship request is Pending. Administrators will verify any purchase before confirming it here.')
                record('sponsorship', 'New school form sponsorship request', obj)
        except IntegrityError:
            raise ValidationError('You already have an open request for this form.')

    @action(detail=True, methods=['get'])
    def evidence(self, request, pk=None):
        obj = self.get_object()
        if request.user.role != 'admin' and obj.sponsor_id != request.user.pk: raise PermissionDenied()
        if not obj.purchase_file: raise ValidationError('No receipt file has been submitted.')
        return FileResponse(obj.purchase_file.open('rb'), as_attachment=True, filename='purchase-receipt' + __import__('pathlib').Path(obj.purchase_file.name).suffix)

    @action(detail=True, methods=['post'])
    def transition(self, request, pk=None):
        obj = self.get_object()
        operation = request.data.get('operation')
        with transaction.atomic():
            obj = FormSponsorship.objects.select_for_update().get(pk=obj.pk)
            if operation == 'accept':
                if request.user.role != 'donor': raise PermissionDenied()
                # Conditional update also guards engines without row-level SELECT FOR UPDATE.
                changed = FormSponsorship.objects.filter(pk=obj.pk, status='pending', sponsor__isnull=True).update(sponsor=request.user, status='accepted', updated_at=timezone.now())
                if not changed: raise ValidationError('Another sponsor already accepted this request.')
                obj.refresh_from_db()
            elif operation == 'release':
                if request.user.role != 'admin' and obj.sponsor_id != request.user.pk: raise PermissionDenied()
                if obj.status != 'accepted': raise ValidationError('Only an unsubmitted commitment can be released. Ask an administrator to review submitted evidence.')
                obj.sponsor = None; obj.status = 'pending'
                for key in ['purchase_reference', 'purchase_evidence', 'form_pin', 'serial_number', 'purchase_file']: setattr(obj, key, '')
                obj.save()
            elif operation == 'submit':
                if obj.sponsor_id != request.user.pk or request.user.role != 'donor': raise PermissionDenied()
                if obj.status != 'accepted': raise ValidationError('Accept this request before submitting evidence.')
                for key in ['purchase_reference', 'purchase_evidence', 'form_pin', 'serial_number']:
                    setattr(obj, key, text(request.data, key, 10000 if key == 'purchase_evidence' else 200))
                uploaded = request.FILES.get('purchase_file')
                if uploaded:
                    header = uploaded.read(12); uploaded.seek(0)
                    valid = header.startswith(b'%PDF-') or header.startswith(b'\x89PNG\r\n\x1a\n') or header.startswith(b'\xff\xd8\xff')
                    if uploaded.size > 10 * 1024 * 1024 or not valid:
                        raise ValidationError('Upload a PDF, PNG, or JPEG receipt no larger than 10 MB.')
                    import uuid
                    extension = '.pdf' if header.startswith(b'%PDF-') else ('.png' if header.startswith(b'\x89PNG') else '.jpg')
                    uploaded.name = f'{uuid.uuid4().hex}{extension}'
                    obj.purchase_file = uploaded
                obj.status = 'awaiting_verification'; obj.save()
                PurchaseEvidenceArchive.objects.create(request=obj, submitted_by=request.user, purchase_reference=obj.purchase_reference, purchase_evidence=obj.purchase_evidence, form_pin=obj.form_pin, serial_number=obj.serial_number, purchase_file=obj.purchase_file.name)
            elif operation == 'verify':
                if request.user.role != 'admin': raise PermissionDenied()
                if obj.status != 'awaiting_verification': raise ValidationError('Purchase evidence must be submitted first.')
                obj.next_steps = text(request.data, 'next_steps')
                c = obj.conversation or Conversation.objects.create(owner=obj.applicant, kind='sponsorship', subject=f'Purchased: {obj.form.title}')
                c.expert = request.user; c.status = 'assigned'; c.save()
                add_message(c, f'Administrator verified: your {obj.form.title} form from {obj.form.institution.name} has been purchased. Next steps: {obj.next_steps}')
                obj.conversation = c; obj.status = 'fulfilled'; obj.verified_by = request.user; obj.save()
                if obj.legacy_order_id:
                    obj.legacy_order.status = 'sponsored'; obj.legacy_order.save(update_fields=['status'])
            elif operation == 'return':
                if request.user.role != 'admin': raise PermissionDenied()
                if obj.status != 'awaiting_verification': raise ValidationError('No evidence awaiting review.')
                obj.status = 'accepted'; obj.save()
            else: raise ValidationError('Unknown operation.')
            if obj.conversation_id and operation != 'verify':
                add_message(obj.conversation, f'School form sponsorship status: {obj.get_status_display()}. Open School Form Sponsorships for details.')
            record('sponsor_response', f'School form request: {obj.get_status_display()}', obj)
            event = Activity.objects.filter(object_id=str(obj.pk)).first()
            alert(obj.applicant, f'School form: {obj.get_status_display()}', event)
            if obj.sponsor_id: alert(obj.sponsor, f'School form: {obj.get_status_display()}', event)
        return Response(self.get_serializer(obj).data)

class ActivityViewSet(mixins.ListModelMixin, viewsets.GenericViewSet):
    permission_classes = [IsAdmin]
    serializer_class = ActivitySerializer
    queryset = Activity.objects.all()
