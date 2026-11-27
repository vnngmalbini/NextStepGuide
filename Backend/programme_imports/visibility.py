from django.db.models import Q


def public_course_query(prefix=''):
    """Withhold unreviewed automatic candidates; existing manual text/source data remains visible."""
    return (Q(**{prefix + 'import_record__isnull': True}) |
            Q(**{prefix + 'import_record__publication_status': 'published'}) |
            Q(**{prefix + 'description__gt': ''}) | Q(**{prefix + 'entry_requirements__gt': ''}) |
            Q(**{prefix + 'duration__gt': ''}) | Q(**{prefix + 'cutoff_source_name__gt': ''}))


def with_institution_counts(queryset):
    from django.db.models import Count, IntegerField, OuterRef, Subquery
    from django.db.models.functions import Coalesce
    from careers.models import Course
    counts = Course.objects.filter(institution_id=OuterRef('institution_id')).filter(public_course_query()).order_by().values('institution_id').annotate(total=Count('id')).values('total')
    return queryset.annotate(institution_course_count=Coalesce(Subquery(counts, output_field=IntegerField()), 0))
