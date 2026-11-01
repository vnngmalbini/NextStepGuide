from django.contrib import admin, messages
from django.urls import reverse
from django.utils.html import format_html

from .models import Donation, ImpactReport, Partner, PartnershipApplication, Project


@admin.register(Donation)
class DonationAdmin(admin.ModelAdmin):
    list_display = ('donor_email', 'project', 'amount', 'status', 'created_at', 'paid_at')
    list_filter = ('status',)
    search_fields = ('donor_email', 'donor_name', 'reference')


@admin.register(Project)
class ProjectAdmin(admin.ModelAdmin):
    list_display = ('title', 'region', 'status', 'target_amount', 'created_at')
    list_filter = ('status', 'region')
    search_fields = ('title',)


@admin.register(ImpactReport)
class ImpactReportAdmin(admin.ModelAdmin):
    list_display = ('title', 'project', 'tag', 'published_at')
    list_filter = ('tag',)
    search_fields = ('title',)


@admin.register(PartnershipApplication)
class PartnershipApplicationAdmin(admin.ModelAdmin):
    """Setting the status to Approved (here or with the bulk action) lists
    the applicant on the website's Partners page; see PartnershipApplication.sync_partner."""

    list_display = ('full_name', 'partner_type', 'email', 'phone', 'status', 'on_website', 'submitted_at')
    list_filter = ('status', 'partner_type')
    search_fields = ('full_name', 'email', 'phone', 'organisation_name')
    readonly_fields = (
        'full_name', 'phone', 'email', 'partner_type', 'organisation_name', 'message', 'submitted_at', 'partner_link',
    )
    actions = ('approve', 'decline')

    def has_add_permission(self, request):
        return False

    @admin.display(boolean=True, description='On website')
    def on_website(self, obj):
        partner = getattr(obj, 'partner', None)
        return bool(partner and partner.is_active)

    @admin.display(description='Website partner')
    def partner_link(self, obj):
        partner = getattr(obj, 'partner', None)
        if partner is None:
            return 'Not listed yet. Set the status to Approved to add them to the Partners page.'
        url = reverse('admin:donations_partner_change', args=[partner.pk])
        state = 'shown on the website' if partner.is_active else 'hidden'
        return format_html('<a href="{}">{}</a> ({}). Edit it to add a logo, website or description.', url, partner.name, state)

    def _set_status(self, request, queryset, status, verb):
        # Save one at a time (not queryset.update) so each runs sync_partner.
        for application in queryset:
            application.status = status
            application.save(update_fields=['status'])
        self.message_user(request, f'{queryset.count()} application(s) {verb}.', messages.SUCCESS)

    @admin.action(description='Approve selected and show on the Partners page')
    def approve(self, request, queryset):
        self._set_status(request, queryset, PartnershipApplication.Status.APPROVED, 'approved and listed as partners')

    @admin.action(description='Decline selected (hides them from the Partners page)')
    def decline(self, request, queryset):
        self._set_status(request, queryset, PartnershipApplication.Status.DECLINED, 'declined')


@admin.register(Partner)
class PartnerAdmin(admin.ModelAdmin):
    list_display = ('name', 'partner_type', 'is_active', 'display_order')
    list_filter = ('partner_type', 'is_active')
    list_editable = ('is_active', 'display_order')
    search_fields = ('name',)
    raw_id_fields = ('application',)
