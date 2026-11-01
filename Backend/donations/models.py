import uuid

from django.db import models


class Project(models.Model):
    """A fund/project donors can direct a donation toward (e.g. "Rural Coding
    Bootcamp"). `raised_amount` is computed from real linked Donations rather
    than stored, so it can never drift from the truth.
    """

    class Status(models.TextChoices):
        ACTIVE = 'active', 'Active'
        COMPLETED = 'completed', 'Completed'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    icon = models.CharField(max_length=50, blank=True, null=True)
    title = models.CharField(max_length=255)
    region = models.CharField(max_length=100, blank=True, null=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.ACTIVE)
    description = models.TextField(blank=True, null=True)
    target_amount = models.DecimalField(max_digits=12, decimal_places=2, blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'projects'
        ordering = ['title']

    def __str__(self):
        return self.title


class ImpactReport(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project = models.ForeignKey(
        Project, on_delete=models.SET_NULL, blank=True, null=True, related_name='impact_reports'
    )
    icon = models.CharField(max_length=50, blank=True, null=True)
    title = models.CharField(max_length=255)
    tag = models.CharField(max_length=50, blank=True, null=True)
    description = models.TextField(blank=True, null=True)
    published_at = models.DateField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'impact_reports'
        ordering = ['-published_at']

    def __str__(self):
        return self.title


class Donation(models.Model):
    class Status(models.TextChoices):
        PENDING = 'pending', 'Pending'
        SUCCESS = 'success', 'Success'
        FAILED = 'failed', 'Failed'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    donor = models.ForeignKey(
        'accounts.DonorProfile', on_delete=models.SET_NULL, blank=True, null=True, related_name='donations'
    )
    project = models.ForeignKey(
        Project, on_delete=models.SET_NULL, blank=True, null=True, related_name='donations'
    )
    donor_name = models.CharField(max_length=255, blank=True, null=True)
    donor_email = models.EmailField()
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    reference = models.CharField(max_length=64, unique=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    created_at = models.DateTimeField(auto_now_add=True)
    paid_at = models.DateTimeField(blank=True, null=True)

    class Meta:
        db_table = 'donations'
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.donor_email}, GHS {self.amount} ({self.status})'


class PartnerType(models.TextChoices):
    INDIVIDUAL = 'individual', 'Individual'
    FAMILY = 'family', 'Family'
    NGO = 'ngo', 'NGO'


class PartnershipApplication(models.Model):
    """A "Become a partner" form submission, kept so the team can follow
    up. Setting the status to Approved publishes the applicant as a Partner
    on the website; moving it away from Approved hides that Partner again.
    The form tells applicants their name is listed if they're approved.
    """

    class Status(models.TextChoices):
        NEW = 'new', 'New'
        CONTACTED = 'contacted', 'Contacted'
        APPROVED = 'approved', 'Approved'
        DECLINED = 'declined', 'Declined'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    full_name = models.CharField(max_length=255)
    phone = models.CharField(max_length=30)
    email = models.EmailField()
    partner_type = models.CharField(max_length=20, choices=PartnerType.choices)
    organisation_name = models.CharField(max_length=255, blank=True)
    message = models.TextField(blank=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.NEW)
    submitted_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'partnership_applications'
        ordering = ['-submitted_at']

    def __str__(self):
        return f'{self.full_name} ({self.get_partner_type_display()}) @ {self.submitted_at}'

    @property
    def public_name(self):
        if self.partner_type == PartnerType.NGO and self.organisation_name:
            return self.organisation_name
        return self.full_name

    def save(self, *args, **kwargs):
        super().save(*args, **kwargs)
        self.sync_partner()

    def sync_partner(self):
        """Keep the linked public Partner in step with the approval status.

        The Partner is created once, on first approval; after that staff
        can edit its name, logo or description freely and later approvals
        only switch it back on rather than overwriting their edits.
        """
        partner = Partner.objects.filter(application=self).first()
        approved = self.status == self.Status.APPROVED
        if partner is None:
            if approved:
                Partner.objects.create(application=self, name=self.public_name, partner_type=self.partner_type)
        elif partner.is_active != approved:
            partner.is_active = approved
            partner.save(update_fields=['is_active'])


class Partner(models.Model):
    """A partner shown publicly on the Partners page (and the home page's
    "Supported by" row when it has a logo). Created automatically when a
    PartnershipApplication is approved, or added by hand in Django admin."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    application = models.OneToOneField(
        PartnershipApplication, on_delete=models.SET_NULL, blank=True, null=True, related_name='partner',
        help_text='The "Become a partner" request this partner came from, if any.',
    )
    name = models.CharField(max_length=255)
    partner_type = models.CharField(max_length=20, choices=PartnerType.choices)
    logo = models.ImageField(upload_to='partners/', blank=True, null=True)
    website = models.URLField(blank=True)
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True, help_text='Untick to hide this partner from the website.')
    display_order = models.PositiveIntegerField(default=0, help_text='Lower numbers are shown first.')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'partners'
        ordering = ['display_order', 'name']

    def __str__(self):
        return self.name
