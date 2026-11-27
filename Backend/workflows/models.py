import uuid
from .storage import private_evidence_storage
from django.conf import settings
from django.db import models

class ExpertPresence(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    specialty = models.CharField(max_length=40, default='career')
    available_until = models.DateTimeField(null=True, blank=True, db_index=True)

class Conversation(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name='support_conversations')
    expert = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, null=True, blank=True, related_name='expert_conversations')
    kind = models.CharField(max_length=40, default='career', db_index=True)
    subject = models.CharField(max_length=200)
    status = models.CharField(max_length=20, default='pending', db_index=True)
    appointment = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True, db_index=True)

class Message(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    conversation = models.ForeignKey(Conversation, on_delete=models.CASCADE, related_name='messages')
    sender = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, null=True, blank=True)
    body = models.TextField()
    automated = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    class Meta:
        ordering = ['created_at', 'id']

class ConversationRead(models.Model):
    conversation = models.ForeignKey(Conversation, on_delete=models.CASCADE)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    read_at = models.DateTimeField()
    class Meta:
        constraints = [models.UniqueConstraint(fields=['conversation', 'user'], name='unique_conversation_reader')]

class FormSponsorship(models.Model):
    class Status(models.TextChoices):
        PENDING = 'pending', 'Pending'
        ACCEPTED = 'accepted', 'Accepted by Sponsor'
        VERIFICATION = 'awaiting_verification', 'Awaiting Verification'
        FULFILLED = 'fulfilled', 'Fulfilled'
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    applicant = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name='form_requests')
    form = models.ForeignKey('marketplace.ApplicationForm', on_delete=models.PROTECT)
    legacy_order = models.OneToOneField('marketplace.FormOrder', null=True, blank=True, on_delete=models.PROTECT)
    supporting_information = models.TextField()
    contact_details = models.TextField()
    sponsor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, null=True, blank=True, related_name='form_commitments')
    status = models.CharField(max_length=30, choices=Status.choices, default=Status.PENDING, db_index=True)
    purchase_reference = models.CharField(max_length=200, blank=True)
    purchase_evidence = models.TextField(blank=True)
    purchase_file = models.FileField(storage=private_evidence_storage, upload_to='sponsorships/', blank=True)
    form_pin = models.CharField(max_length=200, blank=True)
    serial_number = models.CharField(max_length=200, blank=True)
    next_steps = models.TextField(blank=True)
    verified_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, null=True, blank=True, related_name='+')
    conversation = models.OneToOneField(Conversation, on_delete=models.PROTECT, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    class Meta:
        ordering = ['-created_at', 'id']
        constraints = [models.UniqueConstraint(fields=['applicant', 'form'], condition=~models.Q(status='fulfilled'), name='one_open_form_request')]

class Activity(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    category = models.CharField(max_length=50, db_index=True)
    summary = models.CharField(max_length=250)
    object_id = models.CharField(max_length=80, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    class Meta:
        ordering = ['-created_at', 'id']

class PurchaseEvidenceArchive(models.Model):
    request = models.ForeignKey(FormSponsorship, on_delete=models.PROTECT, related_name='evidence_history')
    submitted_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    purchase_reference = models.CharField(max_length=200)
    purchase_evidence = models.TextField()
    form_pin = models.CharField(max_length=200)
    serial_number = models.CharField(max_length=200)
    purchase_file = models.FileField(storage=private_evidence_storage, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
