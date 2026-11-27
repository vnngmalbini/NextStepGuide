import uuid
from django.conf import settings
from django.db import models


class Status(models.TextChoices):
    PENDING = 'pending', 'Pending'
    PROCESSING = 'processing', 'Processing'
    COMPLETED = 'completed', 'Completed'
    PARTIAL = 'partially_completed', 'Partially completed'
    FAILED = 'failed', 'Failed'
    REVIEW = 'awaiting_review', 'Awaiting review'


class InstitutionSource(models.Model):
    institution = models.OneToOneField('accounts.Institution', on_delete=models.CASCADE, related_name='programme_source')
    official_url = models.URLField(max_length=1000, blank=True)
    approval = models.CharField(max_length=20, default='pending', choices=[('pending', 'Pending identity check'), ('stored', 'Stored institution URL'), ('approved', 'Administrator approved'), ('review', 'Review required')])
    seed_urls = models.JSONField(default=list, blank=True)
    allowed_hosts = models.JSONField(default=list, blank=True)
    candidate_urls = models.JSONField(default=list, blank=True)
    note = models.CharField(max_length=500, blank=True)
    approved_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL)
    updated_at = models.DateTimeField(auto_now=True)

    def clean(self):
        from django.core.exceptions import ValidationError
        from .fetch import FetchError, validated_url
        try:
            if self.official_url:
                self.official_url = validated_url(self.official_url)
            if not isinstance(self.seed_urls, list) or not isinstance(self.allowed_hosts, list):
                raise ValidationError('Source seeds and hosts must be lists.')
            self.seed_urls = [validated_url(url) for url in self.seed_urls]
            for host in self.allowed_hosts:
                validated_url('https://' + host + '/')
        except (FetchError, TypeError):
            raise ValidationError('Sources must be public HTTP(S) URLs without credentials or secret query parameters.') from None


class ImportRun(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    status = models.CharField(max_length=25, choices=Status.choices, default=Status.PENDING)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL)
    created_at = models.DateTimeField(auto_now_add=True)
    finished_at = models.DateTimeField(null=True, blank=True)
    total = models.PositiveIntegerField(default=0)
    max_pages = models.PositiveIntegerField(default=20)
    refresh = models.BooleanField(default=False)


class ImportJob(models.Model):
    run = models.ForeignKey(ImportRun, on_delete=models.CASCADE, related_name='jobs')
    institution = models.ForeignKey('accounts.Institution', on_delete=models.PROTECT, related_name='programme_import_jobs')
    status = models.CharField(max_length=25, choices=Status.choices, default=Status.PENDING, db_index=True)
    attempts = models.PositiveIntegerField(default=0)
    lease_token = models.UUIDField(null=True, blank=True)
    lease_until = models.DateTimeField(null=True, blank=True, db_index=True)
    state = models.JSONField(default=dict, blank=True)
    counts = models.JSONField(default=dict, blank=True)
    reason = models.CharField(max_length=1000, blank=True)
    started_at = models.DateTimeField(null=True, blank=True)
    finished_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=['run', 'institution'], name='unique_run_institution')]
        ordering = ['id']


class ImportPage(models.Model):
    job = models.ForeignKey(ImportJob, on_delete=models.CASCADE, related_name='pages')
    url = models.URLField(max_length=1500)
    status = models.CharField(max_length=30)
    reason = models.CharField(max_length=500, blank=True)
    content_hash = models.CharField(max_length=64, blank=True)
    programmes_found = models.PositiveIntegerField(default=0)
    checked_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=['job', 'url'], name='unique_job_page')]


class ProgrammeRecord(models.Model):
    course = models.OneToOneField('careers.Course', on_delete=models.CASCADE, related_name='import_record')
    institution = models.ForeignKey('accounts.Institution', on_delete=models.CASCADE)
    identity = models.CharField(max_length=64)
    qualification = models.CharField(max_length=120)
    managed_snapshot = models.JSONField(default=dict)
    last_checked_at = models.DateTimeField()
    publication_status = models.CharField(max_length=20, default='awaiting_review', choices=[('published', 'Published'), ('awaiting_review', 'Awaiting review')])
    created_by_import = models.BooleanField(default=False)

    class Meta:
        constraints = [models.UniqueConstraint(fields=['institution', 'identity'], name='unique_import_programme')]


class ProgrammeOffering(models.Model):
    course = models.ForeignKey('careers.Course', on_delete=models.CASCADE, related_name='offerings')
    identity = models.CharField(max_length=64)
    campus = models.CharField(max_length=250, blank=True)
    study_mode = models.CharField(max_length=120, blank=True)
    entry_route = models.CharField(max_length=200, blank=True)
    duration = models.CharField(max_length=100, blank=True)
    specialisations = models.JSONField(default=list, blank=True)
    entry_requirements = models.TextField(blank=True)
    required_subjects = models.TextField(blank=True)
    minimum_aggregate = models.CharField(max_length=250, blank=True)
    competitive_cutoff = models.CharField(max_length=100, blank=True)
    admission_year = models.CharField(max_length=100, blank=True)
    source_urls = models.JSONField(default=list)
    last_checked_at = models.DateTimeField()
    managed_snapshot = models.JSONField(default=dict)

    class Meta:
        constraints = [models.UniqueConstraint(fields=['course', 'identity'], name='unique_programme_offering')]
        ordering = ['campus', 'study_mode', 'entry_route', 'id']


class ImportIssue(models.Model):
    job = models.ForeignKey(ImportJob, on_delete=models.CASCADE, related_name='issues')
    institution = models.ForeignKey('accounts.Institution', on_delete=models.CASCADE)
    course = models.ForeignKey('careers.Course', null=True, blank=True, on_delete=models.SET_NULL)
    kind = models.CharField(max_length=80)
    message = models.CharField(max_length=1000)
    source_url = models.URLField(max_length=1500, blank=True)
    proposed = models.JSONField(default=dict, blank=True)
    resolved = models.BooleanField(default=False)
    resolution = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)


class ImportSchedule(models.Model):
    institution = models.ForeignKey('accounts.Institution', null=True, blank=True, on_delete=models.CASCADE)
    enabled = models.BooleanField(default=False)
    interval_days = models.PositiveIntegerField(default=30)
    next_run_at = models.DateTimeField()
    last_run = models.ForeignKey(ImportRun, null=True, blank=True, on_delete=models.SET_NULL)


class ImportAttempt(models.Model):
    job = models.ForeignKey(ImportJob, on_delete=models.CASCADE, related_name='history')
    number = models.PositiveIntegerField()
    status = models.CharField(max_length=25, choices=Status.choices, default=Status.PROCESSING)
    started_at = models.DateTimeField(auto_now_add=True)
    finished_at = models.DateTimeField(null=True)
    reason = models.CharField(max_length=1000, blank=True)
    counts = models.JSONField(default=dict)

    class Meta:
        constraints = [models.UniqueConstraint(fields=['job', 'number'], name='unique_import_attempt')]


class WorkerHeartbeat(models.Model):
    name = models.CharField(max_length=50, primary_key=True, default='programme-worker')
    last_seen_at = models.DateTimeField()
