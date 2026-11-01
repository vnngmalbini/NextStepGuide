import uuid

from django.db import models


class RiskAssessment(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    youth = models.ForeignKey('accounts.YouthProfile', on_delete=models.CASCADE, related_name='risk_assessments')
    counselor = models.ForeignKey(
        'accounts.CounselorProfile', on_delete=models.PROTECT, related_name='risk_assessments'
    )
    risk_score = models.DecimalField(max_digits=5, decimal_places=2)
    assessed_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'risk_assessments'

    def __str__(self):
        return f'{self.youth} @ {self.risk_score}'


class DropoutRiskAssessment(models.Model):
    """One dropout early-warning assessment recorded by a counsellor.

    `assessment_type` says what produced it: an approved, internally
    evaluated model (MODEL_PREDICTION) or the preliminary warning-sign
    checklist (PRELIMINARY_HEURISTIC). Only model predictions carry a risk
    estimate and category; a checklist result never does.
    """

    class EducationLevel(models.TextChoices):
        BASIC = 'BASIC', 'Basic School'
        JHS = 'JHS', 'JHS'
        SHS = 'SHS', 'SHS'
        TERTIARY = 'TERTIARY', 'Tertiary'

    class AssessmentType(models.TextChoices):
        MODEL_PREDICTION = 'MODEL_PREDICTION', 'Approved model prediction'
        PRELIMINARY_HEURISTIC = 'PRELIMINARY_HEURISTIC', 'Preliminary warning-sign checklist'

    class RiskCategory(models.TextChoices):
        ELEVATED = 'ELEVATED', "At or above the model's follow-up threshold"
        NOT_ELEVATED = 'NOT_ELEVATED', "Below the model's follow-up threshold"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    youth = models.ForeignKey(
        'accounts.YouthProfile', on_delete=models.CASCADE, related_name='dropout_risk_assessments'
    )
    counselor = models.ForeignKey(
        'accounts.CounselorProfile', on_delete=models.PROTECT, related_name='dropout_risk_assessments'
    )
    education_level = models.CharField(max_length=12, choices=EducationLevel.choices)
    assessment_type = models.CharField(
        max_length=24, choices=AssessmentType.choices, default=AssessmentType.PRELIMINARY_HEURISTIC
    )
    input_data = models.JSONField(default=dict)
    # Calibrated model estimate and threshold category, model predictions only.
    risk_probability = models.DecimalField(max_digits=5, decimal_places=4, null=True, blank=True)
    risk_level = models.CharField(max_length=12, choices=RiskCategory.choices, null=True, blank=True)
    prediction_horizon_days = models.PositiveIntegerField(null=True, blank=True)
    # Indicators as [{"label", "kind", ...}]; older rows hold plain strings.
    risk_factors = models.JSONField(default=list)
    recommendations = models.JSONField(default=list)
    limitations = models.JSONField(default=list)
    model_version = models.CharField(max_length=80, blank=True, default='')
    # Snapshot of the model (or checklist) description at assessment time.
    assessment_metadata = models.JSONField(default=dict, blank=True)
    assessed_at = models.DateTimeField(auto_now_add=True)

    # Counsellor follow-up: context the indicators cannot capture, and whether
    # the suggested support turned out to be appropriate.
    counselor_notes = models.TextField(blank=True, default='')
    intervention_appropriate = models.BooleanField(null=True, blank=True)
    follow_up_recorded_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'dropout_risk_assessments'
        ordering = ['-assessed_at']

    def __str__(self):
        return f'{self.youth}, {self.get_assessment_type_display()} ({self.assessed_at:%Y-%m-%d})'


class DropoutModelApproval(models.Model):
    """Governance record that lets a trained model artifact serve
    predictions. A model is only loaded when an *active* approval exists for
    its level and the artifact's SHA-256 matches the one recorded here, so a
    replaced or tampered file is never loaded.
    """

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    model_id = models.CharField(max_length=80, unique=True)
    education_level = models.CharField(max_length=12, choices=DropoutRiskAssessment.EducationLevel.choices)
    artifact_sha256 = models.CharField(max_length=64)
    approved_by = models.ForeignKey(
        'accounts.User', on_delete=models.SET_NULL, null=True, blank=True, related_name='dropout_model_approvals'
    )
    approved_by_name = models.CharField(max_length=150)
    review_notes = models.TextField()
    approved_at = models.DateTimeField(auto_now_add=True)
    is_active = models.BooleanField(default=True)
    revoked_at = models.DateTimeField(null=True, blank=True)
    revocation_reason = models.TextField(blank=True, default='')

    class Meta:
        db_table = 'dropout_model_approvals'
        ordering = ['-approved_at']
        constraints = [
            models.UniqueConstraint(
                fields=['education_level'], condition=models.Q(is_active=True),
                name='one_active_dropout_model_per_level',
            ),
        ]

    def __str__(self):
        return f'{self.model_id} ({"active" if self.is_active else "inactive"})'


class RiskIndicator(models.Model):
    class Category(models.TextChoices):
        ACADEMIC_DECLINE = 'academic_decline', 'Academic Decline'
        ABSENTEEISM = 'absenteeism', 'Absenteeism'
        FINANCIAL_DISTRESS = 'financial_distress', 'Financial Distress'
        BEHAVIOURAL_CHANGE = 'behavioural_change', 'Behavioural Change'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    assessment = models.ForeignKey(RiskAssessment, on_delete=models.CASCADE, related_name='indicators')
    category = models.CharField(max_length=30, choices=Category.choices)
    description = models.TextField(blank=True, null=True)
    weight = models.DecimalField(max_digits=5, decimal_places=2)

    class Meta:
        db_table = 'risk_indicators'

    def __str__(self):
        return f'{self.category} ({self.weight})'


class Intervention(models.Model):
    class Status(models.TextChoices):
        PENDING = 'pending', 'Pending'
        IN_PROGRESS = 'in_progress', 'In Progress'
        RESOLVED = 'resolved', 'Resolved'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    assessment = models.ForeignKey(RiskAssessment, on_delete=models.CASCADE, related_name='interventions')
    recommendation = models.TextField()
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)

    class Meta:
        db_table = 'interventions'

    def __str__(self):
        return self.recommendation[:50]


class CounselingSession(models.Model):
    class SessionType(models.TextChoices):
        ACADEMIC_CHECKIN = 'academic_checkin', 'Academic Check-in'
        HOME_VISIT = 'home_visit', 'Home Visit'
        MENTORSHIP_PAIRING = 'mentorship_pairing', 'Mentorship Pairing'
        CRISIS_SUPPORT = 'crisis_support', 'Crisis Support'
        OTHER = 'other', 'Other'

    class Status(models.TextChoices):
        UPCOMING = 'upcoming', 'Upcoming'
        COMPLETED = 'completed', 'Completed'
        CANCELLED = 'cancelled', 'Cancelled'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    youth = models.ForeignKey('accounts.YouthProfile', on_delete=models.CASCADE, related_name='counseling_sessions')
    counselor = models.ForeignKey(
        'accounts.CounselorProfile', on_delete=models.CASCADE, related_name='counseling_sessions'
    )
    session_type = models.CharField(max_length=30, choices=SessionType.choices)
    scheduled_at = models.DateTimeField()
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.UPCOMING)
    notes = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'counseling_sessions'
        ordering = ['scheduled_at']

    def __str__(self):
        return f'{self.youth}, {self.get_session_type_display()} @ {self.scheduled_at}'


class AttendanceRecord(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    youth = models.ForeignKey('accounts.YouthProfile', on_delete=models.CASCADE, related_name='attendance_records')
    date = models.DateField()
    present = models.BooleanField(default=True)
    recorded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'attendance_records'
        unique_together = ('youth', 'date')
        ordering = ['-date']

    def __str__(self):
        return f'{self.youth}, {self.date} ({"present" if self.present else "absent"})'


class AcademicRecord(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    youth = models.ForeignKey('accounts.YouthProfile', on_delete=models.CASCADE, related_name='academic_records')
    subject = models.CharField(max_length=100)
    score = models.DecimalField(max_digits=5, decimal_places=2)
    recorded_at = models.DateField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'academic_records'
        ordering = ['-recorded_at']

    def __str__(self):
        return f'{self.youth}, {self.subject}: {self.score}'
