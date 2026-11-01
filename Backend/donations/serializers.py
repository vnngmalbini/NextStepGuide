from decimal import Decimal

from django.db.models import Sum
from rest_framework import serializers

from .models import Donation, ImpactReport, Partner, PartnershipApplication, PartnerType, Project


class ProjectSerializer(serializers.ModelSerializer):
    # Computed from real linked Donations rather than stored, so it can
    # never drift from what donors actually gave. ProjectViewSet annotates
    # these as `raised_amount_agg`/`donor_count_agg` via correlated
    # subqueries (one query for the whole list, not two per project); the
    # per-object fallback below only runs for a Project fetched ad hoc
    # elsewhere (e.g. nested inside a single Donation) without that annotation.
    raised_amount = serializers.SerializerMethodField()
    donor_count = serializers.SerializerMethodField()

    class Meta:
        model = Project
        fields = [
            'id', 'icon', 'title', 'region', 'status', 'description', 'target_amount',
            'raised_amount', 'donor_count', 'created_at',
        ]

    def get_raised_amount(self, obj):
        if hasattr(obj, 'raised_amount_agg'):
            return obj.raised_amount_agg
        total = obj.donations.filter(status=Donation.Status.SUCCESS).aggregate(total=Sum('amount'))['total']
        return total or Decimal('0')

    def get_donor_count(self, obj):
        if hasattr(obj, 'donor_count_agg'):
            return obj.donor_count_agg
        return obj.donations.filter(status=Donation.Status.SUCCESS).values('donor_email').distinct().count()


class ImpactReportSerializer(serializers.ModelSerializer):
    project = ProjectSerializer(read_only=True)
    project_id = serializers.PrimaryKeyRelatedField(
        queryset=Project.objects.all(), source='project', write_only=True, required=False, allow_null=True
    )

    class Meta:
        model = ImpactReport
        fields = ['id', 'icon', 'title', 'tag', 'description', 'published_at', 'project', 'project_id', 'created_at']


class DonationSerializer(serializers.ModelSerializer):
    project = ProjectSerializer(read_only=True)

    class Meta:
        model = Donation
        fields = [
            'id', 'donor_name', 'donor_email', 'amount', 'reference', 'status', 'created_at', 'paid_at', 'project',
        ]
        read_only_fields = ['id', 'reference', 'status', 'created_at', 'paid_at']


class PartnerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Partner
        fields = ['id', 'name', 'partner_type', 'logo', 'website', 'description', 'is_active', 'display_order']


class PartnershipApplicationSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(max_length=120, trim_whitespace=True)
    phone = serializers.RegexField(
        r'^\+?[0-9 ()-]{7,20}$',
        max_length=30,
        error_messages={'invalid': 'Enter a valid phone number.'},
    )
    email = serializers.EmailField(max_length=254)
    partner_type = serializers.ChoiceField(
        choices=PartnerType.choices,
        error_messages={'invalid_choice': 'Choose individual, family or NGO.'},
    )
    organisation_name = serializers.CharField(max_length=255, required=False, allow_blank=True, trim_whitespace=True)
    message = serializers.CharField(max_length=3000, required=False, allow_blank=True, trim_whitespace=True)
    # Honeypot: hidden from people by the form, so only bots fill it in.
    website = serializers.CharField(required=False, allow_blank=True, write_only=True, max_length=200)

    class Meta:
        model = PartnershipApplication
        fields = [
            'id', 'full_name', 'phone', 'email', 'partner_type', 'organisation_name', 'message', 'status',
            'submitted_at', 'website',
        ]
        read_only_fields = ['id', 'status', 'submitted_at']

    def validate_full_name(self, value):
        # The name goes into the notification email; reject line breaks and
        # control characters (email header injection).
        if any(ord(char) < 32 or ord(char) == 127 for char in value):
            raise serializers.ValidationError('Please enter your name on a single line.')
        return value

    def validate(self, attrs):
        if attrs.get('partner_type') == PartnerType.NGO and not attrs.get('organisation_name'):
            raise serializers.ValidationError({'organisation_name': 'Please enter the name of your NGO.'})
        if attrs.get('partner_type') != PartnerType.NGO:
            attrs['organisation_name'] = ''
        return attrs

    def create(self, validated_data):
        validated_data.pop('website', None)
        return super().create(validated_data)
