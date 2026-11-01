import json

from django.http import StreamingHttpResponse
from django.urls import reverse
from rest_framework import permissions, status, viewsets
from rest_framework.exceptions import APIException, ValidationError
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from common.permissions import IsAdminOrReadOnly, IsCounselorOrAdmin

from .ai_auntie import AuntieServiceError, get_auntie_reply
from .models import ContactMessage, EscalationContact, HelpRequest
from .notifications import notify_team_of_contact_message, send_contact_confirmation
from .serializers import ContactMessageSerializer, EscalationContactSerializer, HelpRequestSerializer
from .site_assistant import (
    MAX_MESSAGE_LENGTH,
    AssistantServiceError,
    clean_history,
    clean_page_path,
    get_assistant_reply,
    stream_assistant_reply,
)


class AuntieUnavailable(APIException):
    status_code = 503
    default_detail = 'Auntie DERA is temporarily unavailable. Please try again in a moment.'
    default_code = 'auntie_unavailable'


class AuntieChatView(APIView):
    """Anonymous, stateless chat with Auntie DERA (SRS NFR-2.3: no identity attached or stored).

    The conversation lives entirely in the frontend's memory; each request sends the prior
    turns as `history` for context and nothing is persisted server-side.
    """

    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'auntie_chat'

    def post(self, request, *args, **kwargs):
        message = str(request.data.get('message', '')).strip()
        if not message:
            raise ValidationError({'message': 'This field is required.'})

        history = request.data.get('history') or []
        if not isinstance(history, list):
            raise ValidationError({'history': 'Must be a list.'})

        try:
            reply = get_auntie_reply(history, message)
        except AuntieServiceError as exc:
            raise AuntieUnavailable() from exc

        return Response({'reply': reply}, status=status.HTTP_200_OK)


class AssistantUnavailable(APIException):
    status_code = 503
    default_detail = "I'm having trouble responding right now. Please try again in a moment."
    default_code = 'assistant_unavailable'


class SiteAssistantChatView(APIView):
    """Stateless chat with the site-wide NextStepGuide AI Assistant.

    Open to visitors and signed-in users alike; when a valid token is sent
    the user's role (read from the token, never the request body) decides
    which pages the assistant may point to. Nothing is persisted: the
    frontend keeps the conversation and sends recent turns as `history`.
    """

    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'assistant_chat'

    def post(self, request, *args, **kwargs):
        message = str(request.data.get('message', '')).strip()
        if not message:
            raise ValidationError({'message': 'Please type a message.'})
        if len(message) > MAX_MESSAGE_LENGTH:
            raise ValidationError({'message': f'Please keep your message under {MAX_MESSAGE_LENGTH} characters.'})

        history = request.data.get('history') or []
        if not isinstance(history, list):
            raise ValidationError({'history': 'Must be a list.'})

        args = (request.user, message, clean_history(history), clean_page_path(request.data.get('page')))

        if request.data.get('stream') is True:
            # Newline-delimited JSON events, so the reply appears word by word.
            events = stream_assistant_reply(*args)
            response = StreamingHttpResponse(
                (json.dumps(event) + '\n' for event in events),
                content_type='application/x-ndjson',
            )
            response['Cache-Control'] = 'no-cache'
            response['X-Accel-Buffering'] = 'no'  # don't let a proxy hold the stream back
            return response

        try:
            result = get_assistant_reply(*args)
        except AssistantServiceError as exc:
            raise AssistantUnavailable() from exc

        return Response(result, status=status.HTTP_200_OK)


class EscalationContactViewSet(viewsets.ModelViewSet):
    queryset = EscalationContact.objects.all().order_by('name')
    serializer_class = EscalationContactSerializer
    permission_classes = [IsAdminOrReadOnly]
    filterset_fields = ['type']


class HelpRequestViewSet(viewsets.ModelViewSet):
    """Anonymous by design (SRS NFR-2.3): anyone can submit a request with
    no authentication and no identity ever recorded; only counselor/admin
    staff can list, read, or triage submitted requests.
    """

    queryset = HelpRequest.objects.all().order_by('-submitted_at')
    serializer_class = HelpRequestSerializer
    filterset_fields = ['category', 'escalation_contact']

    def get_permissions(self):
        if self.action == 'create':
            return [permissions.AllowAny()]
        return [IsCounselorOrAdmin()]


class ContactMessageViewSet(viewsets.ModelViewSet):
    """Public "Contact Us" submissions. Anyone can submit one; only staff
    can read the list back (the sender isn't shown any of it again).
    """

    queryset = ContactMessage.objects.all()
    serializer_class = ContactMessageSerializer
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'contact_message'

    def get_permissions(self):
        if self.action == 'create':
            return [permissions.AllowAny()]
        return [IsCounselorOrAdmin()]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        if serializer.validated_data.get('website'):
            # Honeypot was filled in, so this is a bot: answer like a normal
            # success (so it doesn't adapt) but save and email nothing.
            return Response({'detail': 'Message received.'}, status=status.HTTP_201_CREATED)
        self.perform_create(serializer)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    def perform_create(self, serializer):
        # Saved first, so the enquiry is kept (and visible in Django admin)
        # even if the email provider is down. The visitor's success message
        # only says the message was received, never that an email arrived.
        message = serializer.save()
        admin_url = self.request.build_absolute_uri(
            reverse('admin:helpcentre_contactmessage_change', args=[message.pk])
        )
        notify_team_of_contact_message(message, admin_url=admin_url)
        send_contact_confirmation(message)
