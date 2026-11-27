from django.contrib import admin
from django import forms
from .models import InstitutionSource, ImportRun, ImportJob, ImportIssue, ImportPage, ImportSchedule, ProgrammeOffering, ProgrammeRecord


class ImportAdmin(admin.ModelAdmin):
    def has_module_permission(self, request):
        return bool(request.user.is_superuser or getattr(request.user, 'role', None) == 'admin') and super().has_module_permission(request)

    def has_view_permission(self, request, obj=None):
        return self.has_module_permission(request) and super().has_view_permission(request, obj)

    def has_change_permission(self, request, obj=None):
        return self.has_module_permission(request) and super().has_change_permission(request, obj)

    def has_add_permission(self, request):
        return self.has_module_permission(request) and super().has_add_permission(request)

    def has_delete_permission(self, request, obj=None):
        return False


class SourceAdminForm(forms.ModelForm):
    class Meta:
        model = InstitutionSource
        fields = '__all__'

    def clean(self):
        cleaned = super().clean()
        from .api import SourceSerializer
        serializer = SourceSerializer(instance=self.instance, data={key: cleaned[key] for key in ('official_url', 'seed_urls', 'allowed_hosts', 'approval') if key in cleaned}, partial=True)
        if not serializer.is_valid():
            raise forms.ValidationError('Use public source URLs and hostnames without credentials. Approved sources require a valid official URL.')
        cleaned.update(serializer.validated_data)
        return cleaned


@admin.register(InstitutionSource)
class SourceAdmin(ImportAdmin):
    form = SourceAdminForm
    list_display = ['institution', 'approval', 'official_url', 'updated_at']
    list_filter = ['approval']
    search_fields = ['institution__name']
    readonly_fields = ['candidate_urls', 'approved_by', 'updated_at']

    def save_model(self, request, obj, form, change):
        if obj.approval == 'approved':
            obj.approved_by = request.user
        super().save_model(request, obj, form, change)


@admin.register(ImportJob)
class JobAdmin(ImportAdmin):
    list_display = ['institution', 'run', 'status', 'attempts', 'reason']
    list_filter = ['status', 'run']
    search_fields = ['institution__name']
    readonly_fields = ['state', 'lease_token', 'lease_until', 'counts']


@admin.register(ProgrammeOffering)
class OfferingAdmin(ImportAdmin):
    list_display = ['course', 'campus', 'study_mode', 'entry_route', 'last_checked_at']
    search_fields = ['course__title', 'course__institution__name']
    readonly_fields = ['managed_snapshot', 'identity', 'last_checked_at']


@admin.register(ProgrammeRecord)
class RecordAdmin(ImportAdmin):
    list_display = ['course', 'institution', 'qualification', 'publication_status', 'created_by_import']
    list_filter = ['publication_status', 'created_by_import']
    search_fields = ['course__title', 'institution__name']
    readonly_fields = ['course', 'institution', 'identity', 'managed_snapshot', 'last_checked_at', 'created_by_import']

    def save_model(self, request, obj, form, change):
        if change and 'publication_status' in form.changed_data:
            obj.managed_snapshot['_publication_editor_lock'] = True
        super().save_model(request, obj, form, change)


for model in (ImportRun, ImportIssue, ImportPage, ImportSchedule):
    admin.site.register(model, ImportAdmin)
