from datetime import date

from rest_framework import serializers

from accounts.models import Institution
from accounts.serializers import InstitutionSerializer

from .models import CareerMatch, CareerPath, Career, Course, CounsellorMessage, Opportunity, QuizResponse, Scholarship
from .scholarship_status import compute_status, days_remaining, next_deadline


class ScholarshipMiniSerializer(serializers.ModelSerializer):
    """Scholarship fields only, no nested career_path, so CareerPathSerializer
    can list a career's scholarships without recursing back into itself.
    """

    class Meta:
        model = Scholarship
        fields = ['id', 'title', 'provider', 'education_level', 'deadline', 'eligibility_criteria', 'source_url']


class InstitutionMiniSerializer(serializers.ModelSerializer):
    class Meta:
        model = Institution
        fields = ['id', 'name', 'type', 'region', 'logo_url', 'location', 'website_url']


class CareerPathRefSerializer(serializers.ModelSerializer):
    """Slim reference used when nesting a career path inside a Career,
    Course, or Scholarship, avoids recursing back into itself.
    """

    class Meta:
        model = CareerPath
        fields = ['id', 'title', 'trait']


class CourseMiniSerializer(serializers.ModelSerializer):
    """Course fields plus a slim institution, used when nesting courses
    under a CareerPath or a Career, without the full read-more detail.
    """

    institution = InstitutionMiniSerializer(read_only=True)

    class Meta:
        model = Course
        fields = [
            'id', 'title', 'institution', 'level', 'duration', 'faculty',
            'description', 'cutoff_point', 'cutoff_point_year',
        ]


class CareerMiniSerializer(serializers.ModelSerializer):
    """Career fields only, used when nesting careers under a CareerPath,
    without the full read-more detail (day_to_day, courses).
    """

    class Meta:
        model = Career
        fields = ['id', 'title', 'summary', 'typical_earnings']


class CareerSerializer(serializers.ModelSerializer):
    career_path = CareerPathRefSerializer(read_only=True)
    career_path_id = serializers.PrimaryKeyRelatedField(
        queryset=CareerPath.objects.all(), source='career_path', write_only=True
    )
    courses = CourseMiniSerializer(many=True, read_only=True)

    class Meta:
        model = Career
        fields = [
            'id', 'title', 'career_path', 'career_path_id', 'summary', 'day_to_day',
            'typical_earnings', 'courses',
        ]


class CourseSerializer(serializers.ModelSerializer):
    institution = InstitutionSerializer(read_only=True)
    institution_id = serializers.PrimaryKeyRelatedField(
        queryset=Institution.objects.all(), source='institution', write_only=True
    )
    career_path = CareerPathRefSerializer(read_only=True)
    career_path_id = serializers.PrimaryKeyRelatedField(
        queryset=CareerPath.objects.all(), source='career_path', write_only=True
    )
    careers = CareerMiniSerializer(many=True, read_only=True)
    careers_ids = serializers.PrimaryKeyRelatedField(
        queryset=Career.objects.all(), source='careers', write_only=True, many=True, required=False
    )

    class Meta:
        model = Course
        fields = [
            'id', 'title', 'institution', 'institution_id', 'career_path', 'career_path_id',
            'careers', 'careers_ids', 'level', 'duration', 'faculty', 'department',
            'description', 'entry_requirements', 'core_requirements', 'elective_requirements',
            'additional_requirements', 'cutoff_point', 'cutoff_point_year',
            'cutoff_point_system', 'career_opportunities',
        ]


class CareerPathSerializer(serializers.ModelSerializer):
    trait_display = serializers.CharField(source='get_trait_display', read_only=True)
    institutions = InstitutionSerializer(many=True, read_only=True)
    scholarships = ScholarshipMiniSerializer(many=True, read_only=True)
    careers = CareerMiniSerializer(many=True, read_only=True)
    courses = CourseMiniSerializer(many=True, read_only=True)
    career_count = serializers.IntegerField(source='careers.count', read_only=True)
    course_count = serializers.IntegerField(source='courses.count', read_only=True)

    class Meta:
        model = CareerPath
        fields = [
            'id', 'title', 'trait', 'trait_display', 'description', 'earnings_range',
            'qualification_required', 'institutions', 'scholarships',
            'careers', 'courses', 'career_count', 'course_count',
        ]


class OpportunitySerializer(serializers.ModelSerializer):
    class Meta:
        model = Opportunity
        fields = ['id', 'icon', 'title', 'subtitle', 'description', 'tag', 'region', 'deadline', 'url', 'created_at']


def _validate_string_list(value, allowed=None):
    if not isinstance(value, list) or not all(isinstance(v, str) and v.strip() for v in value):
        raise serializers.ValidationError('Must be a list of non-empty text values.')
    if allowed is not None:
        unknown = sorted(set(value) - set(allowed))
        if unknown:
            raise serializers.ValidationError(f'Unknown value(s): {", ".join(unknown)}')
    return [v.strip() for v in value]


def _validate_dated_items(value, date_required):
    """[{"label": ..., "date": "YYYY-MM-DD"}] (rounds) or
    [{"label": ..., "date"?: ..., "when"?: ...}] (other important dates)."""
    if not isinstance(value, list):
        raise serializers.ValidationError('Must be a list.')
    cleaned = []
    for item in value:
        if not isinstance(item, dict) or not str(item.get('label', '')).strip():
            raise serializers.ValidationError('Each entry needs a "label".')
        entry = {'label': str(item['label']).strip()}
        if item.get('date'):
            try:
                entry['date'] = date.fromisoformat(str(item['date'])).isoformat()
            except ValueError as exc:
                raise serializers.ValidationError(f'Invalid date for "{entry["label"]}".') from exc
        elif date_required:
            raise serializers.ValidationError(f'"{entry["label"]}" needs a date.')
        if not date_required and str(item.get('when', '')).strip():
            entry['when'] = str(item['when']).strip()
        if not date_required and 'date' not in entry and 'when' not in entry:
            raise serializers.ValidationError(f'"{entry["label"]}" needs a date or a "when" description.')
        cleaned.append(entry)
    return cleaned


class ScholarshipSerializer(serializers.ModelSerializer):
    career_path = CareerPathRefSerializer(read_only=True)
    career_path_id = serializers.PrimaryKeyRelatedField(
        queryset=CareerPath.objects.all(), source='career_path', write_only=True, required=False, allow_null=True
    )
    # Derived from the dates on every read, see careers/scholarship_status.py.
    status = serializers.SerializerMethodField()
    next_deadline = serializers.SerializerMethodField()
    days_remaining = serializers.SerializerMethodField()

    class Meta:
        model = Scholarship
        fields = [
            'id', 'title', 'provider', 'description', 'education_level', 'study_levels', 'fields_of_study',
            'provider_country', 'destination', 'destination_detail', 'eligible_nationality',
            'eligibility_criteria', 'eligibility', 'funding_type', 'benefits',
            'opening_date', 'deadline', 'deadline_note', 'deadline_rounds', 'is_rolling', 'important_dates',
            'application_steps', 'application_url', 'official_website', 'source_url', 'source_name',
            'status_override', 'verification_status', 'last_verified_at', 'is_featured',
            'needs_review', 'review_note', 'link_status', 'link_checked_at',
            'career_path', 'career_path_id', 'status', 'next_deadline', 'days_remaining',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['link_status', 'link_checked_at', 'created_at', 'updated_at']

    # Internal review bookkeeping; status_override stays public because the
    # site needs it to show an early closure.
    ADMIN_ONLY_FIELDS = ('needs_review', 'review_note', 'link_status', 'link_checked_at')

    def to_representation(self, instance):
        data = super().to_representation(instance)
        request = self.context.get('request')
        user = getattr(request, 'user', None)
        if getattr(user, 'role', None) != 'admin':
            for field in self.ADMIN_ONLY_FIELDS:
                data.pop(field, None)
        return data

    def get_status(self, obj):
        return compute_status(obj)

    def get_next_deadline(self, obj):
        deadline = next_deadline(obj)
        return deadline.isoformat() if deadline else None

    def get_days_remaining(self, obj):
        return days_remaining(obj)

    def validate_study_levels(self, value):
        return _validate_string_list(value, Scholarship.StudyLevel.values)

    def validate_fields_of_study(self, value):
        return _validate_string_list(value, Scholarship.Field.values)

    def validate_eligibility(self, value):
        return _validate_string_list(value)

    def validate_benefits(self, value):
        return _validate_string_list(value)

    def validate_application_steps(self, value):
        return _validate_string_list(value)

    def validate_deadline_rounds(self, value):
        return _validate_dated_items(value, date_required=True)

    def validate_important_dates(self, value):
        return _validate_dated_items(value, date_required=False)

    def validate(self, attrs):
        opening = attrs.get('opening_date', getattr(self.instance, 'opening_date', None))
        deadline = attrs.get('deadline', getattr(self.instance, 'deadline', None))
        if opening and deadline and deadline < opening:
            raise serializers.ValidationError({'deadline': 'Deadline cannot be before the opening date.'})
        status = attrs.get('verification_status')
        if status == Scholarship.VerificationStatus.VERIFIED and not attrs.get(
            'last_verified_at', getattr(self.instance, 'last_verified_at', None)
        ):
            raise serializers.ValidationError({'last_verified_at': 'A verified listing needs a "last verified" date.'})
        return attrs


class CareerMatchSerializer(serializers.ModelSerializer):
    class Meta:
        model = CareerMatch
        fields = ['id', 'quiz_response', 'career_path', 'match_score']


class CounsellorMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = CounsellorMessage
        fields = ['id', 'role', 'content', 'created_at']
        read_only_fields = ['id', 'role', 'created_at']


class QuizResponseSerializer(serializers.ModelSerializer):
    matches = CareerMatchSerializer(many=True, read_only=True)

    class Meta:
        model = QuizResponse
        fields = ['id', 'youth', 'submitted_at', 'matches']
        read_only_fields = ['id', 'youth', 'submitted_at']
