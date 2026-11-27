from django.contrib import admin
from django.utils import timezone

from .models import Career, CareerMatch, CareerPath, Course, Opportunity, ProgrammeCareerPathway, QuizResponse, Scholarship
from .scholarship_status import compute_status


class CareerMatchInline(admin.TabularInline):
    model = CareerMatch
    extra = 0


class CareerInline(admin.TabularInline):
    model = Career
    extra = 0


@admin.register(CareerPath)
class CareerPathAdmin(admin.ModelAdmin):
    list_display = ('title', 'earnings_range', 'qualification_required')
    search_fields = ('title',)
    inlines = [CareerInline]


@admin.register(Career)
class CareerAdmin(admin.ModelAdmin):
    list_display = ('title', 'career_path', 'typical_earnings')
    list_filter = ('career_path',)
    search_fields = ('title',)


class ProgrammeCareerPathwayInline(admin.TabularInline):
    model = ProgrammeCareerPathway
    autocomplete_fields = ('career',)
    extra = 0


class PathwayReviewFilter(admin.SimpleListFilter):
    title = 'career pathway evidence'
    parameter_name = 'pathway_review'

    def lookups(self, request, model_admin):
        return [('pending', 'Needs evidence'), ('verified', 'Has evidence')]

    def queryset(self, request, queryset):
        if self.value() in ('pending', 'verified'):
            return queryset.filter(career_pathways__isnull=self.value() == 'pending').distinct()
        return queryset


@admin.register(Course)
class CourseAdmin(admin.ModelAdmin):
    list_display = ('title', 'institution', 'career_path', 'level', 'cutoff_source_kind')
    list_filter = (PathwayReviewFilter, 'cutoff_source_kind', 'career_path', 'level', 'institution__type')
    search_fields = ('title', 'institution__name')
    inlines = [ProgrammeCareerPathwayInline]


@admin.register(Opportunity)
class OpportunityAdmin(admin.ModelAdmin):
    list_display = ('title', 'tag', 'region', 'deadline')
    list_filter = ('tag', 'region')
    search_fields = ('title', 'subtitle')


@admin.register(Scholarship)
class ScholarshipAdmin(admin.ModelAdmin):
    list_display = (
        'title', 'provider', 'current_status', 'deadline', 'verification_status', 'last_verified_at',
        'is_featured', 'needs_review', 'link_status',
    )
    list_filter = ('verification_status', 'is_featured', 'needs_review', 'destination', 'funding_type', 'status_override')
    search_fields = ('title', 'provider')
    readonly_fields = ('link_status', 'link_checked_at', 'source_content_hash', 'created_at', 'updated_at')
    actions = ['mark_verified_today', 'close_early', 'reopen_automatic', 'feature', 'unfeature', 'clear_review_flag']
    fieldsets = (
        (None, {'fields': ('title', 'provider', 'description', 'career_path', 'is_featured')}),
        ('Who and where', {'fields': (
            'study_levels', 'fields_of_study', 'education_level', 'provider_country', 'destination',
            'destination_detail', 'eligible_nationality', 'eligibility', 'eligibility_criteria',
        )}),
        ('Funding', {'fields': ('funding_type', 'benefits')}),
        ('Dates', {'fields': (
            'opening_date', 'deadline', 'deadline_note', 'deadline_rounds', 'is_rolling', 'important_dates',
            'status_override',
        )}),
        ('Applying', {'fields': ('application_steps', 'application_url', 'official_website')}),
        ('Source & verification', {'fields': (
            'source_name', 'source_url', 'verification_status', 'last_verified_at', 'needs_review', 'review_note',
            'link_status', 'link_checked_at', 'source_content_hash', 'created_at', 'updated_at',
        )}),
    )

    @admin.display(description='Status')
    def current_status(self, obj):
        return compute_status(obj).replace('_', ' ').title()

    @admin.action(description='Mark verified today')
    def mark_verified_today(self, request, queryset):
        eligible = queryset.exclude(source_url='').exclude(source_name='')
        skipped = queryset.count() - eligible.count()
        eligible.update(
            verification_status=Scholarship.VerificationStatus.VERIFIED,
            last_verified_at=timezone.localdate(),
            needs_review=False,
        )
        if skipped:
            self.message_user(request, f'{skipped} listings were not marked verified because their named source or URL is missing.', level='warning')

    @admin.action(description='Close early (official notice)')
    def close_early(self, request, queryset):
        queryset.update(status_override=Scholarship.StatusOverride.CLOSED)

    @admin.action(description='Reopen (status from dates)')
    def reopen_automatic(self, request, queryset):
        queryset.update(status_override=Scholarship.StatusOverride.AUTO)

    @admin.action(description='Feature')
    def feature(self, request, queryset):
        queryset.update(is_featured=True)

    @admin.action(description='Unfeature')
    def unfeature(self, request, queryset):
        queryset.update(is_featured=False)

    @admin.action(description='Clear review flag')
    def clear_review_flag(self, request, queryset):
        queryset.update(needs_review=False, review_note='')


@admin.register(QuizResponse)
class QuizResponseAdmin(admin.ModelAdmin):
    list_display = ('youth', 'submitted_at')
    search_fields = ('youth__full_name',)
    inlines = [CareerMatchInline]
