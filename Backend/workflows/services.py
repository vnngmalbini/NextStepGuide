from datetime import timedelta
from django.db import transaction
from django.utils import timezone
from accounts.models import Notification, User
from .models import Activity, Conversation, ExpertPresence, Message

SPECIALTIES = ('career', 'financial_hardship', 'family_pressure', 'pregnancy', 're_enrolment', 'general')

def alert(user, title, obj):
    link = f'/dashboard/{user.role}/messages'
    if getattr(obj, 'conversation_id', None): link += f'?conversation={obj.conversation_id}'
    if getattr(obj, 'category', '') == 'sponsor_response' and user.role == 'donor': link = '/dashboard/donor/sponsorships'
    Notification.objects.create(user=user, category='workflow', title=title, message='Open your dashboard for details.', link=link, related_object_id=obj.id)

def record(category, summary, obj):
    Activity.objects.create(category=category, summary=summary, object_id=str(obj.pk))

def add_message(conversation, body, sender=None):
    message = Message.objects.create(conversation=conversation, body=body, sender=sender, automated=sender is None)
    conversation.updated_at = timezone.now()
    conversation.save(update_fields=['updated_at'])
    recipients = {conversation.owner_id, conversation.expert_id} - {None, getattr(sender, 'pk', None)}
    for user in User.objects.filter(pk__in=recipients):
        alert(user, 'New conversation message', message)
    return message

@transaction.atomic
def route(owner, kind, subject, body, appointment=None):
    # Lock presence rows so two arrivals cannot both reserve the same expert.
    presence = ExpertPresence.objects.select_for_update().filter(
        specialty=kind, available_until__gt=timezone.now(), user__is_active=True,
        user__is_staff=True, user__role='counselor',
    ).exclude(user__expert_conversations__status='assigned').order_by('available_until').first()
    expert = presence.user if presence and not appointment else None
    c = Conversation.objects.create(owner=owner, kind=kind, subject=subject, expert=expert,
        status='assigned' if expert else 'pending', appointment=appointment)
    add_message(c, body, owner)
    add_message(c, 'Welcome. I am the automated routing assistant. Your request has been sent to a human expert.' if expert else
        'Welcome. I am the automated routing assistant. No matching human expert is available now. Your request is pending; we will notify you here when an expert responds. Appointment times are requests until staff confirm.')
    if expert:
        presence.available_until = timezone.now()
        presence.save(update_fields=['available_until'])
    record('counselling' if kind == 'career' else 'help', 'New human support request', c)
    return c
