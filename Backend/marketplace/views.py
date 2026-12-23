import uuid

from django.conf import settings
from django.db.models import Count, Prefetch
from django.utils import timezone
from rest_framework import permissions, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response

from accounts.models import Institution
from common.permissions import IsAdmin, IsAdminOrReadOnly, IsOwnerDonorOrAdmin, IsOwnerYouthOrAdmin

from .models import ApplicationForm, FormOrder, Payment, Sponsorship
from .serializers import (
    ApplicationFormSerializer,
    FormOrderSerializer,
    PaymentSerializer,
    SponsorshipSerializer,
)


# Relations the order/sponsorship serializers walk for every row.
SPONSORSHIP_RELATED = ('donor', 'order__form__institution')
ORDER_RELATED = ('payment', 'sponsorship__donor', 'sponsorship__order__form__institution')


class ApplicationFormViewSet(viewsets.ModelViewSet):
    # The course count comes with the institutions, not as one query per form.
    queryset = ApplicationForm.objects.prefetch_related(
        Prefetch('institution', queryset=Institution.objects.annotate(courses_count=Count('courses'))),
    ).order_by('title')
    serializer_class = ApplicationFormSerializer
    permission_classes = [IsAdminOrReadOnly]
    filterset_fields = ['institution']
    # The Forms Marketplace filters by institution type client-side and
    # reads one response, so return every form at once (same as the
    # Scholarship Hub), with 58+ forms, page 1 alone hid most of them.
    pagination_class = None


class FormOrderViewSet(viewsets.ModelViewSet):
    serializer_class = FormOrderSerializer
    permission_classes = [permissions.IsAuthenticated, IsOwnerYouthOrAdmin]
    filterset_fields = ['status', 'order_type', 'form']

    def get_queryset(self):
        user = self.request.user
        if user.role == 'admin':
            return FormOrder.objects.select_related(*ORDER_RELATED).order_by('-created_at')
        youth_profile = getattr(user, 'youth_profile', None)
        if youth_profile is None:
            return FormOrder.objects.none()
        return FormOrder.objects.filter(youth=youth_profile).select_related(*ORDER_RELATED).order_by('-created_at')

    def perform_create(self, serializer):
        youth_profile = getattr(self.request.user, 'youth_profile', None)
        if youth_profile is None:
            raise PermissionDenied('Only youth accounts can place form orders.')
        form = serializer.validated_data.get('form')
        order_type = serializer.validated_data.get('order_type')
        # Direct purchase needs a real price to charge (simulate_payment
        # charges order.form.price_ghs). Sponsorship requests don't, the
        # donor decides the amount when they fund it, so those are fine
        # to submit even for forms we don't have a confirmed fee for yet.
        if form is not None and form.public_price_ghs is None and order_type == FormOrder.OrderType.DIRECT_PURCHASE:
            raise PermissionDenied(
                'This form has no listed price yet. Apply directly on the institution\'s official site instead.'
            )
        if order_type == FormOrder.OrderType.SPONSORSHIP_REQUEST:
            raise ValidationError('Use School Form Sponsorships to submit supporting information and contact details.')
        serializer.save(youth=youth_profile)

    @action(detail=True, methods=['post'], url_path='simulate-payment')
    def simulate_payment(self, request, pk=None):
        """Stands in for a real MTN MoMo webhook/callback until real
        merchant credentials are available. Only reachable by the order's
        owner or an admin (same permission_classes as the rest of this
        viewset), keeping direct Payment writes admin-only everywhere else.

        DEBUG-only: this marks an order PAID with no money moving, so it
        must never be reachable once real MoMo credentials replace it.
        """
        if not settings.DEBUG:
            raise PermissionDenied('Payment simulation is disabled outside DEBUG.')
        order = self.get_object()
        if order.order_type != FormOrder.OrderType.DIRECT_PURCHASE:
            return Response(
                {'detail': 'Only direct-purchase orders can be paid.'}, status=400
            )
        price = order.form.public_price_ghs
        if price is None:
            raise PermissionDenied('Check the official admissions page for the current application fee.')
        payment, _ = Payment.objects.update_or_create(
            order=order,
            defaults={
                'momo_reference': f'SIM-{uuid.uuid4().hex[:12].upper()}',
                'amount': price,
                'status': Payment.Status.SUCCESS,
                'paid_at': timezone.now(),
            },
        )
        order.status = FormOrder.Status.PAID
        order.save(update_fields=['status'])
        return Response(FormOrderSerializer(order).data)


class PaymentViewSet(viewsets.ModelViewSet):
    serializer_class = PaymentSerializer
    filterset_fields = ['status', 'order']

    def get_permissions(self):
        if self.request.method in permissions.SAFE_METHODS:
            return [permissions.IsAuthenticated()]
        return [IsAdmin()]

    def get_queryset(self):
        # Scoping happens entirely here (not via object-level permission
        # checks): Payment has no direct `youth` field to check against
        # (only via `order.youth`), so a non-owner's payment is excluded
        # from the queryset and yields a 404 rather than a 403 on retrieve.
        user = self.request.user
        if not user.is_authenticated:
            return Payment.objects.none()
        if user.role == 'admin':
            return Payment.objects.all().order_by('-paid_at')
        youth_profile = getattr(user, 'youth_profile', None)
        if youth_profile is None:
            return Payment.objects.none()
        return Payment.objects.filter(order__youth=youth_profile).order_by('-paid_at')


class SponsorshipViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = SponsorshipSerializer
    permission_classes = [permissions.IsAuthenticated, IsOwnerDonorOrAdmin]
    filterset_fields = ['order', 'donor']

    def get_queryset(self):
        user = self.request.user
        if user.role == 'admin':
            return Sponsorship.objects.select_related(*SPONSORSHIP_RELATED).order_by('-funded_at')
        donor_profile = getattr(user, 'donor_profile', None)
        if donor_profile is None:
            return Sponsorship.objects.none()
        return Sponsorship.objects.filter(donor=donor_profile).select_related(*SPONSORSHIP_RELATED).order_by('-funded_at')

    def perform_create(self, serializer):
        donor_profile = getattr(self.request.user, 'donor_profile', None)
        if donor_profile is None:
            raise PermissionDenied('Only donor accounts can create sponsorships.')
        serializer.save(donor=donor_profile)
