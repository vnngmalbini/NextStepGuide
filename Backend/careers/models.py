import uuid

from django.db import models
from django.utils import timezone


class CareerPath(models.Model):
    class Trait(models.TextChoices):
        """Legacy career-field buckets selected from the client's RIASEC
        profile. The quiz scores Holland's six interest types client-side,
        then cross-walks the strongest type to one of these fields so existing
        career, course, institution and scholarship records remain compatible.
        """

        TECH = 'TECH', 'Technology & Computing'
        PEOPLE = 'PEOPLE', 'Healthcare, Education & Social Services'
        CREATIVE = 'CREATIVE', 'Arts, Media & Design'
        BUSINESS = 'BUSINESS', 'Business, Finance & Entrepreneurship'
        PRACTICAL = 'PRACTICAL', 'Engineering, Construction & Agriculture'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    title = models.CharField(max_length=255)
    trait = models.CharField(max_length=20, choices=Trait.choices, blank=True, null=True)
    description = models.TextField(blank=True, null=True)
    earnings_range = models.CharField(max_length=100, blank=True, null=True)
    qualification_required = models.CharField(max_length=255, blank=True, null=True)
    institutions = models.ManyToManyField(
        'accounts.Institution', related_name='career_paths', blank=True
    )

    class Meta:
        db_table = 'career_paths'

    def __str__(self):
        return self.title


class Career(models.Model):
    """A specific job/role within a CareerPath field (e.g. "Software Engineer"
    under Technology & Computing), what the quiz results screen counts and
    lists under "careers available in this field", each with its own
    read-more detail page.
    """

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    career_path = models.ForeignKey(CareerPath, on_delete=models.CASCADE, related_name='careers')
    title = models.CharField(max_length=255)
    summary = models.TextField(blank=True, null=True)
    day_to_day = models.TextField(blank=True, null=True)
    typical_earnings = models.CharField(max_length=100, blank=True, null=True)

    class Meta:
        db_table = 'career_roles'
        ordering = ['title']

    def __str__(self):
        return self.title


class Course(models.Model):
    """A real degree/diploma/certificate programme at a real institution that
    prepares a youth for one or more Careers, what the quiz results screen
    lists under "courses you can study to get there", each with its own
    read-more detail page.
    """

    class Level(models.TextChoices):
        CERTIFICATE = 'certificate', 'Certificate'
        DIPLOMA = 'diploma', 'Diploma'
        HND = 'hnd', 'HND'
        BACHELORS = 'bachelors', "Bachelor's Degree"
        MASTERS = 'masters', "Master's Degree"
        DOCTORATE = 'doctorate', 'Doctoral Degree'
        FOUNDATION = 'foundation', 'Foundation / Access'
        SECONDARY = 'secondary', 'Secondary Programme'
        OTHER = 'other', 'Other Qualification'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    title = models.CharField(max_length=255)
    institution = models.ForeignKey('accounts.Institution', on_delete=models.CASCADE, related_name='courses')
    career_path = models.ForeignKey(CareerPath, on_delete=models.CASCADE, related_name='courses')
    careers = models.ManyToManyField(Career, related_name='courses', blank=True)
    level = models.CharField(max_length=20, choices=Level.choices, default=Level.BACHELORS)
    duration = models.CharField(max_length=50, blank=True, null=True)
    faculty = models.CharField(max_length=255, blank=True, default='')
    department = models.CharField(max_length=255, blank=True, default='')
    description = models.TextField(blank=True, null=True)
    entry_requirements = models.TextField(blank=True, null=True)
    core_requirements = models.TextField(blank=True, default='')
    elective_requirements = models.TextField(blank=True, default='')
    additional_requirements = models.TextField(blank=True, default='')
    cutoff_point = models.CharField(max_length=100, blank=True, default='')
    cutoff_point_year = models.CharField(max_length=50, blank=True, default='')
    cutoff_point_system = models.CharField(max_length=255, blank=True, default='')
    cutoff_source_name = models.CharField(max_length=255, blank=True, default='')
    cutoff_source_url = models.URLField(max_length=500, blank=True, default='')
    cutoff_source_kind = models.CharField(
        max_length=20, default='unrecorded',
        choices=[('unrecorded', 'Source not recorded'), ('document', 'Supplied document'), ('publisher', 'Publisher website')],
    )
    career_opportunities = models.JSONField(blank=True, default=list)

    # Fees and verification. Fees are only recorded with the official schedule
    # they came from; anything that could not be confirmed against an official
    # source is listed in `unverified_fields` instead of being estimated.
    class VerificationStatus(models.TextChoices):
        UNREVIEWED = 'unreviewed', 'Not yet reviewed'
        VERIFIED = 'verified', 'Verified against an official source'
        UNVERIFIED = 'unverified', 'Could not be verified'
        CONFLICTING = 'conflicting', 'Conflicts with the official source'

    tuition_fee = models.CharField(max_length=255, blank=True, default='', db_default='')
    tuition_academic_year = models.CharField(max_length=50, blank=True, default='', db_default='')
    tuition_source_url = models.URLField(max_length=500, blank=True, default='', db_default='')
    verification_status = models.CharField(
        max_length=20, choices=VerificationStatus.choices,
        default=VerificationStatus.UNREVIEWED, db_default=VerificationStatus.UNREVIEWED,
    )
    unverified_fields = models.JSONField(blank=True, default=list, db_default=models.Value([], output_field=models.JSONField()))
    verification_notes = models.TextField(blank=True, default='', db_default='')
    last_verified_at = models.DateField(blank=True, null=True)

    class Meta:
        db_table = 'courses'
        ordering = ['title']

    def __str__(self):
        return f'{self.title}, {self.institution}'


class ProgrammeCareerPathway(models.Model):
    course = models.ForeignKey(Course, on_delete=models.CASCADE, related_name='career_pathways')
    career = models.ForeignKey(Career, on_delete=models.CASCADE, related_name='programme_pathways')
    source_url = models.URLField(max_length=500)
    evidence = models.TextField()
    checked_on = models.DateField()
    requirement = models.TextField(blank=True)
    requirement_url = models.URLField(max_length=500, blank=True)

    def clean(self):
        from django.core.exceptions import ValidationError
        from programme_imports.fetch import FetchError, validated_url

        if not self.evidence.strip():
            raise ValidationError({'evidence': 'Record the evidence for this pathway.'})
        for field in ['source_url', 'requirement_url']:
            value = getattr(self, field)
            if field == 'requirement_url' and not (self.requirement or value):
                continue
            try:
                setattr(self, field, validated_url(value))
            except FetchError:
                raise ValidationError({field: 'Enter a public source URL.'}) from None

    class Meta:
        ordering = ['career__title', 'career_id']
        constraints = [
            models.UniqueConstraint(fields=['course', 'career'], name='unique_programme_career_pathway'),
            models.CheckConstraint(condition=~models.Q(source_url='') & ~models.Q(evidence=''), name='pathway_has_evidence'),
            models.CheckConstraint(condition=models.Q(requirement='') | ~models.Q(requirement_url=''), name='pathway_has_requirement_source'),
        ]


class QuizResponse(models.Model):
    """Records that a youth submitted the career-discovery quiz.

    The DBML schema stores no answer payload on this table, capturing raw
    quiz answers and the interest-to-career matching algorithm are explicit
    follow-up work, not invented here.
    """

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    youth = models.ForeignKey('accounts.YouthProfile', on_delete=models.CASCADE, related_name='quiz_responses')
    submitted_at = models.DateTimeField(auto_now_add=True)
    track = models.CharField(max_length=20, blank=True)
    answers = models.JSONField(default=dict, blank=True)
    profile = models.JSONField(default=dict, blank=True)
    submission_key = models.UUIDField(null=True, blank=True, unique=True)

    class Meta:
        db_table = 'quiz_responses'

    def __str__(self):
        return f'{self.youth} @ {self.submitted_at}'


class CareerMatch(models.Model):
    """Server/algorithm-generated match, not user-submitted via the API."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    quiz_response = models.ForeignKey(QuizResponse, on_delete=models.CASCADE, related_name='matches')
    career_path = models.ForeignKey(CareerPath, on_delete=models.PROTECT, related_name='matches')
    match_score = models.DecimalField(max_digits=5, decimal_places=2)

    class Meta:
        db_table = 'career_matches'
        verbose_name_plural = 'career matches'

    def __str__(self):
        return f'{self.career_path} ({self.match_score})'


class CounsellorConversation(models.Model):
    """One ongoing AI career-counsellor thread per youth."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    youth = models.OneToOneField(
        'accounts.YouthProfile', on_delete=models.CASCADE, related_name='counsellor_conversation'
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'counsellor_conversations'

    def __str__(self):
        return f'Counsellor conversation for {self.youth}'


class CounsellorMessage(models.Model):
    class Role(models.TextChoices):
        USER = 'user', 'User'
        ASSISTANT = 'assistant', 'Assistant'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    conversation = models.ForeignKey(CounsellorConversation, on_delete=models.CASCADE, related_name='messages')
    role = models.CharField(max_length=20, choices=Role.choices)
    content = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'counsellor_messages'
        ordering = ['created_at']

    def __str__(self):
        return f'{self.role}: {self.content[:50]}'


class Opportunity(models.Model):
    """An internship, fellowship, or competition surfaced to youth, same
    content-card shape as Mentor/LearningResource so the frontend can render
    all three through the same ContentCard component.
    """

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    icon = models.CharField(max_length=50, blank=True, null=True)
    title = models.CharField(max_length=255)
    subtitle = models.CharField(max_length=255, blank=True, null=True)
    description = models.TextField(blank=True, null=True)
    tag = models.CharField(max_length=50, blank=True, null=True)
    region = models.CharField(max_length=100, blank=True, null=True)
    deadline = models.DateField(blank=True, null=True)
    url = models.URLField(max_length=500, blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'opportunities'
        ordering = ['deadline', 'title']
        verbose_name_plural = 'opportunities'

    def __str__(self):
        return self.title


class Scholarship(models.Model):
    """A scholarship or funding opportunity listed in the Scholarship Hub.

    Only facts confirmed on the provider's official pages belong here.
    Unknown values stay empty (shown as "not currently published") rather
    than guessed. Open/closing-soon/closed status is *not* stored, it's
    derived from the dates on every read (see careers/scholarship_status.py)
    so a listing can never stay "open" after its deadline passes, even with
    no scheduler running. `status_override` exists only for an admin to close
    an opportunity early on official notice.
    """

    class StudyLevel(models.TextChoices):
        JHS = 'jhs', 'JHS'
        SHS = 'shs', 'SHS'
        TVET = 'tvet', 'TVET'
        DIPLOMA = 'diploma', 'Diploma'
        HND = 'hnd', 'HND'
        UNDERGRADUATE = 'undergraduate', 'Undergraduate'
        MASTERS = 'masters', "Master's"
        PHD = 'phd', 'PhD'

    class Field(models.TextChoices):
        ANY = 'any', 'Any field'
        COMPUTER_SCIENCE = 'computer_science', 'Computer Science'
        ENGINEERING = 'engineering', 'Engineering'
        MEDICINE = 'medicine', 'Medicine'
        NURSING = 'nursing', 'Nursing'
        EDUCATION = 'education', 'Education'
        BUSINESS = 'business', 'Business'
        AGRICULTURE = 'agriculture', 'Agriculture'
        LAW = 'law', 'Law'
        ARTS = 'arts', 'Arts'
        SOCIAL_SCIENCES = 'social_sciences', 'Social Sciences'
        STEM = 'stem', 'STEM'
        OTHER = 'other', 'Other'

    class Destination(models.TextChoices):
        GHANA = 'ghana', 'Ghana'
        AFRICA = 'africa', 'Africa'
        UK = 'uk', 'UK'
        USA = 'usa', 'USA'
        CANADA = 'canada', 'Canada'
        EUROPE = 'europe', 'Europe'
        ASIA = 'asia', 'Asia'
        OTHER = 'other', 'Other'

    class FundingType(models.TextChoices):
        FULL = 'full', 'Fully funded'
        PARTIAL = 'partial', 'Partially funded'
        TUITION = 'tuition', 'Tuition only'
        STIPEND = 'stipend', 'Stipend'
        OTHER = 'other', 'Other'
        NOT_SPECIFIED = 'not_specified', 'Not specified'

    class StatusOverride(models.TextChoices):
        AUTO = '', 'Automatic (from dates)'
        CLOSED = 'closed', 'Closed early (official notice)'

    class VerificationStatus(models.TextChoices):
        VERIFIED = 'verified', 'Verified'
        NEEDS_VERIFICATION = 'needs_verification', 'Needs verification'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    title = models.CharField(max_length=255)
    provider = models.CharField(max_length=255, blank=True, null=True)
    description = models.TextField(blank=True, default='')
    # Legacy free-text level, kept for existing API consumers; study_levels
    # is the structured version the Scholarship Hub filters on.
    education_level = models.CharField(max_length=100, blank=True, null=True)
    study_levels = models.JSONField(default=list, blank=True)
    fields_of_study = models.JSONField(default=list, blank=True)
    provider_country = models.CharField(max_length=100, blank=True, default='')
    destination = models.CharField(max_length=20, choices=Destination.choices, blank=True, default='')
    destination_detail = models.CharField(max_length=255, blank=True, default='')
    eligible_nationality = models.CharField(max_length=255, blank=True, default='')
    eligibility_criteria = models.TextField(blank=True, null=True)
    eligibility = models.JSONField(default=list, blank=True)
    funding_type = models.CharField(
        max_length=20, choices=FundingType.choices, default=FundingType.NOT_SPECIFIED
    )
    benefits = models.JSONField(default=list, blank=True)
    opening_date = models.DateField(blank=True, null=True)
    deadline = models.DateField(blank=True, null=True)
    deadline_note = models.CharField(max_length=255, blank=True, default='')
    # Multiple official rounds, e.g. [{"label": "Early decision", "date": "2026-10-15"}].
    deadline_rounds = models.JSONField(default=list, blank=True)
    is_rolling = models.BooleanField(default=False)
    # Other officially published dates, e.g. [{"label": "Interviews", "when": "March-April 2027"}].
    important_dates = models.JSONField(default=list, blank=True)
    application_steps = models.JSONField(default=list, blank=True)
    application_url = models.URLField(max_length=500, blank=True, default='')
    official_website = models.URLField(max_length=500, blank=True, default='')
    source_url = models.URLField(max_length=500, blank=True, null=True)
    source_name = models.CharField(max_length=255, blank=True, default='')
    status_override = models.CharField(
        max_length=20, choices=StatusOverride.choices, blank=True, default=StatusOverride.AUTO
    )
    verification_status = models.CharField(
        max_length=20, choices=VerificationStatus.choices, default=VerificationStatus.NEEDS_VERIFICATION
    )
    last_verified_at = models.DateField(blank=True, null=True)
    is_featured = models.BooleanField(default=False)
    # Set by the check_scholarship_sources command when an official link
    # breaks or an official page changes, flags for human review, never
    # rewrites the listing itself.
    needs_review = models.BooleanField(default=False)
    review_note = models.TextField(blank=True, default='')
    link_status = models.CharField(max_length=20, blank=True, default='')
    link_checked_at = models.DateTimeField(blank=True, null=True)
    source_content_hash = models.CharField(max_length=64, blank=True, default='')
    career_path = models.ForeignKey(
        CareerPath, on_delete=models.SET_NULL, blank=True, null=True, related_name='scholarships'
    )
    created_at = models.DateTimeField(default=timezone.now, editable=False)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'scholarships'

    def __str__(self):
        return self.title
