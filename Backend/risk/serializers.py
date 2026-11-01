from rest_framework import serializers

from .dropout_schema import EDUCATION_LEVELS, normalize_record
from .models import (
    AcademicRecord,
    AttendanceRecord,
    CounselingSession,
    DropoutRiskAssessment,
    Intervention,
    RiskAssessment,
    RiskIndicator,
)


class RiskIndicatorSerializer(serializers.ModelSerializer):
    class Meta:
        model = RiskIndicator
        fields = ['id', 'assessment', 'category', 'description', 'weight']


class InterventionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Intervention
        fields = ['id', 'assessment', 'recommendation', 'status']


class RiskAssessmentSerializer(serializers.ModelSerializer):
    indicators = RiskIndicatorSerializer(many=True, read_only=True)
    interventions = InterventionSerializer(many=True, read_only=True)

    class Meta:
        model = RiskAssessment
        fields = ['id', 'youth', 'counselor', 'risk_score', 'assessed_at', 'indicators', 'interventions']
        read_only_fields = ['id', 'counselor', 'assessed_at']


# Text older rule-based rows stored when no warning sign applied.
_LEGACY_NO_SIGNS = 'No major risk indicators identified'

_STATUS_MESSAGES = {
    'MODEL_PREDICTION': 'Estimate from an approved model for this education level.',
    'PRELIMINARY_HEURISTIC': 'Preliminary checklist, not a machine learning prediction.',
}


def split_indicators(raw):
    """Return (model_associations, observed_circumstances) from a stored
    risk_factors list. Older rows hold plain strings from the rule scorer;
    those are warning signs, never model explanations."""
    associations, circumstances = [], []
    for item in raw or []:
        if isinstance(item, str):
            if item != _LEGACY_NO_SIGNS:
                circumstances.append({'key': None, 'label': item, 'kind': 'warning_sign'})
        elif isinstance(item, dict) and item.get('kind') == 'model_association':
            associations.append(item)
        elif isinstance(item, dict):
            circumstances.append(item)
    return associations, circumstances


class DropoutRiskAssessmentSerializer(serializers.ModelSerializer):
    youth_name = serializers.CharField(source='youth.full_name', read_only=True)
    assessment_status = serializers.CharField(source='assessment_type', read_only=True)
    risk_category = serializers.CharField(source='risk_level', read_only=True, allow_null=True)
    risk_probability = serializers.SerializerMethodField()
    contributing_indicators = serializers.SerializerMethodField()
    observed_circumstances = serializers.SerializerMethodField()
    model = serializers.SerializerMethodField()
    status_message = serializers.SerializerMethodField()

    class Meta:
        model = DropoutRiskAssessment
        fields = [
            'id', 'youth', 'youth_name', 'counselor', 'education_level', 'assessment_status', 'input_data',
            'risk_probability', 'risk_category', 'prediction_horizon_days', 'contributing_indicators',
            'observed_circumstances', 'recommendations', 'limitations', 'model', 'model_version',
            'status_message', 'assessed_at', 'counselor_notes', 'intervention_appropriate',
            'follow_up_recorded_at',
        ]
        read_only_fields = fields

    def get_risk_probability(self, obj):
        return float(obj.risk_probability) if obj.risk_probability is not None else None

    def get_contributing_indicators(self, obj):
        return split_indicators(obj.risk_factors)[0]

    def get_observed_circumstances(self, obj):
        return split_indicators(obj.risk_factors)[1]

    def get_model(self, obj):
        return (obj.assessment_metadata or {}).get('model')

    def get_status_message(self, obj):
        return _STATUS_MESSAGES.get(obj.assessment_type, '')


class DropoutAssessmentFollowUpSerializer(serializers.ModelSerializer):
    """The only fields a counsellor may change after an assessment: their
    own context notes and whether the suggested support was appropriate."""

    counselor_notes = serializers.CharField(max_length=5000, allow_blank=True, required=False)

    class Meta:
        model = DropoutRiskAssessment
        fields = ['counselor_notes', 'intervention_appropriate']


class DropoutPredictionSerializer(serializers.Serializer):
    youth_id = serializers.UUIDField()
    education_level = serializers.ChoiceField(choices=EDUCATION_LEVELS)
    data = serializers.DictField()

    def validate(self, attrs):
        clean, errors = normalize_record(attrs['education_level'], attrs['data'], require_all=True)
        if errors:
            raise serializers.ValidationError({'data': errors})
        attrs['data'] = clean
        return attrs


class CounselingSessionSerializer(serializers.ModelSerializer):
    youth_name = serializers.CharField(source='youth.full_name', read_only=True)
    counselor_name = serializers.CharField(source='counselor.full_name', read_only=True)
    session_type_display = serializers.CharField(source='get_session_type_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        model = CounselingSession
        fields = [
            'id', 'youth', 'youth_name', 'counselor', 'counselor_name', 'session_type', 'session_type_display',
            'scheduled_at', 'status', 'status_display', 'notes', 'created_at',
        ]
        read_only_fields = ['id', 'counselor', 'created_at']


class AttendanceRecordSerializer(serializers.ModelSerializer):
    class Meta:
        model = AttendanceRecord
        fields = ['id', 'youth', 'date', 'present', 'recorded_at']
        read_only_fields = ['id', 'recorded_at']


class AcademicRecordSerializer(serializers.ModelSerializer):
    youth_name = serializers.CharField(source='youth.full_name', read_only=True)

    class Meta:
        model = AcademicRecord
        fields = ['id', 'youth', 'youth_name', 'subject', 'score', 'recorded_at', 'created_at']
        read_only_fields = ['id', 'created_at']
        