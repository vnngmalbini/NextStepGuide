from django.contrib import admin

from .models import (
    AcademicRecord,
    AttendanceRecord,
    CounselingSession,
    DropoutModelApproval,
    DropoutRiskAssessment,
    Intervention,
    RiskAssessment,
    RiskIndicator,
)


class RiskIndicatorInline(admin.TabularInline):
    model = RiskIndicator
    extra = 0


class InterventionInline(admin.TabularInline):
    model = Intervention
    extra = 0


@admin.register(RiskAssessment)
class RiskAssessmentAdmin(admin.ModelAdmin):
    list_display = ('youth', 'counselor', 'risk_score', 'assessed_at')
    list_filter = ('assessed_at',)
    search_fields = ('youth__full_name', 'counselor__full_name')
    inlines = [RiskIndicatorInline, InterventionInline]


@admin.register(CounselingSession)
class CounselingSessionAdmin(admin.ModelAdmin):
    list_display = ('youth', 'counselor', 'session_type', 'scheduled_at', 'status')
    list_filter = ('session_type', 'status')
    search_fields = ('youth__full_name', 'counselor__full_name')


@admin.register(AttendanceRecord)
class AttendanceRecordAdmin(admin.ModelAdmin):
    list_display = ('youth', 'date', 'present')
    list_filter = ('present', 'date')
    search_fields = ('youth__full_name',)


@admin.register(AcademicRecord)
class AcademicRecordAdmin(admin.ModelAdmin):
    list_display = ('youth', 'subject', 'score', 'recorded_at')
    list_filter = ('subject',)
    search_fields = ('youth__full_name', 'subject')


@admin.register(DropoutRiskAssessment)
class DropoutRiskAssessmentAdmin(admin.ModelAdmin):
    list_display = ('youth', 'education_level', 'assessment_type', 'risk_level', 'model_version', 'assessed_at')
    list_filter = ('assessment_type', 'education_level', 'risk_level')
    search_fields = ('youth__full_name', 'counselor__full_name')

    def get_readonly_fields(self, request, obj=None):
        # Assessments are a record of what was shown to a counsellor.
        return [f.name for f in self.model._meta.fields]

    def has_add_permission(self, request):
        return False


@admin.register(DropoutModelApproval)
class DropoutModelApprovalAdmin(admin.ModelAdmin):
    """Read-only: approve or revoke with the approve_dropout_model and
    revoke_dropout_model commands, which verify the artifact hash."""

    list_display = ('model_id', 'education_level', 'is_active', 'approved_by_name', 'approved_at', 'revoked_at')
    list_filter = ('education_level', 'is_active')

    def get_readonly_fields(self, request, obj=None):
        return [f.name for f in self.model._meta.fields]

    def has_add_permission(self, request):
        return False

    def has_delete_permission(self, request, obj=None):
        return False
