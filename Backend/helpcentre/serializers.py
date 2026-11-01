from rest_framework import serializers

from .models import ContactMessage, EscalationContact, HelpRequest


class EscalationContactSerializer(serializers.ModelSerializer):
    class Meta:
        model = EscalationContact
        fields = ['id', 'name', 'type', 'contact_info']


class HelpRequestSerializer(serializers.ModelSerializer):
    """Deliberately exposes no identity field (SRS NFR-2.3).

    Only category/message are writable, and escalation_contact may be set
    by staff during triage. The view must never call
    serializer.save(user=...) or similar, there is no such field to set.
    """

    class Meta:
        model = HelpRequest
        fields = ['id', 'category', 'message', 'submitted_at', 'escalation_contact']
        read_only_fields = ['id', 'submitted_at']


CONTACT_NAME_MAX_LENGTH = 120
CONTACT_MESSAGE_MAX_LENGTH = 5000


class ContactMessageSerializer(serializers.ModelSerializer):
    name = serializers.CharField(max_length=CONTACT_NAME_MAX_LENGTH, trim_whitespace=True)
    email = serializers.EmailField(max_length=254)
    message = serializers.CharField(
        max_length=CONTACT_MESSAGE_MAX_LENGTH,
        trim_whitespace=True,
        error_messages={'max_length': f'Please keep your message under {CONTACT_MESSAGE_MAX_LENGTH} characters.'},
    )
    # Honeypot: hidden from people by the form, so only bots fill it in. The
    # view drops those submissions without saving or emailing anything.
    website = serializers.CharField(required=False, allow_blank=True, write_only=True, max_length=200)

    class Meta:
        model = ContactMessage
        fields = ['id', 'name', 'email', 'message', 'submitted_at', 'is_resolved', 'website']
        read_only_fields = ['id', 'submitted_at', 'is_resolved']

    def validate_name(self, value):
        # The name ends up in the notification email; line breaks or control
        # characters there are the classic email header-injection vector.
        if any(ord(char) < 32 or ord(char) == 127 for char in value):
            raise serializers.ValidationError('Please enter your name on a single line.')
        return value

    def create(self, validated_data):
        validated_data.pop('website', None)
        return super().create(validated_data)
