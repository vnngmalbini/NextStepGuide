from rest_framework import serializers
from .models import Conversation, Message, FormSponsorship, Activity

class MessageSerializer(serializers.ModelSerializer):
    author = serializers.SerializerMethodField()
    def get_author(self, obj):
        if obj.automated: return 'Automated assistant'
        return 'Human expert' if obj.sender_id == obj.conversation.expert_id else ('Administrator' if obj.sender.role == 'admin' else 'Participant')
    class Meta:
        model = Message
        fields = ['id', 'sender', 'author', 'body', 'automated', 'created_at']

class ConversationSerializer(serializers.ModelSerializer):
    unread = serializers.SerializerMethodField()
    expert_name = serializers.SerializerMethodField()
    def get_expert_name(self, obj):
        profile = getattr(obj.expert, 'counselor_profile', None)
        return profile.full_name if profile else ('Support team' if obj.expert_id else None)
    def get_unread(self, obj):
        return getattr(obj, 'unread_count', 0)

    class Meta:
        model = Conversation
        fields = ['id', 'kind', 'subject', 'status', 'expert', 'expert_name', 'appointment', 'created_at', 'updated_at', 'unread']

class FormSponsorshipSerializer(serializers.ModelSerializer):
    institution = serializers.CharField(source='form.institution.name', read_only=True)
    form_title = serializers.CharField(source='form.title', read_only=True)
    application_url = serializers.CharField(source='form.institution.application_url', read_only=True)
    form_price = serializers.DecimalField(source='form.public_price_ghs', max_digits=10, decimal_places=2, read_only=True, allow_null=True)
    status_label = serializers.CharField(source='get_status_display', read_only=True)
    is_sponsor = serializers.SerializerMethodField()
    has_purchase_file = serializers.SerializerMethodField()
    def get_has_purchase_file(self, obj):
        u = self.context['request'].user
        return bool(obj.purchase_file) if u.role == 'admin' or u.pk == obj.sponsor_id else False
    def get_is_sponsor(self, obj): return obj.sponsor_id == self.context['request'].user.pk
    def to_representation(self, obj):
        data = super().to_representation(obj)
        user = self.context['request'].user
        if user.role != 'admin' and obj.applicant_id != user.pk:
            for field in ['applicant', 'supporting_information', 'contact_details', 'conversation', 'next_steps']:
                data.pop(field, None)
        if user.role != 'admin' and obj.sponsor_id != user.pk:
            for field in ['purchase_reference', 'purchase_evidence', 'form_pin', 'serial_number']:
                data.pop(field, None)
        return data
    class Meta:
        model = FormSponsorship
        fields = ['id', 'applicant', 'form', 'institution', 'form_title', 'application_url', 'form_price', 'supporting_information', 'contact_details', 'status', 'status_label', 'is_sponsor', 'has_purchase_file', 'purchase_reference', 'purchase_evidence', 'form_pin', 'serial_number', 'next_steps', 'conversation', 'created_at']
        read_only_fields = ['applicant', 'status', 'purchase_reference', 'purchase_evidence', 'form_pin', 'serial_number', 'next_steps', 'conversation']

class ActivitySerializer(serializers.ModelSerializer):
    link = serializers.SerializerMethodField()
    def get_link(self, obj):
        if obj.category in ('registration',): return '/dashboard/admin/users'
        if obj.category in ('sponsorship', 'sponsor_response'): return '/dashboard/admin/sponsorships'
        if obj.category in ('counselling', 'help', 'assignment', 'resolution'): return '/dashboard/admin/expert-desk'
        if obj.category == 'quiz': return '/dashboard/admin/reports'
        return '/dashboard/admin/activity'
    class Meta:
        model = Activity
        fields = '__all__'
