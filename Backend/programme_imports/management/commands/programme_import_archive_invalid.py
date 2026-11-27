"""Move only provably new, noncanonical automatic candidates into reversible review snapshots."""
import json
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.db.models import Q
from programme_imports.models import ProgrammeRecord, ImportIssue, ImportJob
from programme_imports.extract import programme_name
from programme_imports.storage import normalized
from careers.models import Course


class Command(BaseCommand):
    def add_arguments(self, parser):
        parser.add_argument('--run', required=True)
        parser.add_argument('--original-manual-count', type=int, required=True)
        parser.add_argument('--apply', action='store_true')
        parser.add_argument('--all-unreviewed', action='store_true')

    @transaction.atomic
    def handle(self, *args, **options):
        protected = Q(description__gt='') | Q(entry_requirements__gt='') | Q(duration__gt='') | Q(cutoff_source_name__gt='')
        manual_count = Course.objects.filter(protected).count()
        if manual_count != options['original_manual_count']:
            raise CommandError('Manual-record invariant differs from the pre-import baseline. No automatic archive is permitted.')
        eligible = []
        for record in ProgrammeRecord.objects.select_related('course').filter(publication_status='awaiting_review', institution_id__in=ImportJob.objects.filter(run_id=options['run']).values('institution_id')):
            course = record.course
            if Course.objects.filter(pk=course.pk).filter(protected).exists():
                continue
            parsed = programme_name(course.title)
            if options['all_unreviewed'] or not parsed or normalized(parsed[0]) != normalized(course.title):
                eligible.append(record)
        if options['apply']:
            for record in eligible:
                course = record.course
                job = ImportJob.objects.filter(run_id=options['run'], institution_id=record.institution_id).first()
                course_data = {field.name: str(getattr(course, field.attname)) if field.is_relation else getattr(course, field.name) for field in course._meta.fields}
                course_data['id'] = str(course.pk)
                offerings = list(course.offerings.values('campus', 'study_mode', 'entry_route', 'duration', 'specialisations', 'entry_requirements', 'required_subjects', 'minimum_aggregate', 'competitive_cutoff', 'admission_year', 'source_urls'))
                ImportIssue.objects.create(job=job, institution_id=record.institution_id, kind='quarantined_automatic_candidate',
                    message='Automatic candidate moved to review during extractor revalidation; a full recovery snapshot is retained. No original manual programme was removed.',
                    proposed={'course': course_data, 'qualification': record.qualification, 'offerings': offerings, 'former_course_id': str(course.pk)})
                course.delete()
            if Course.objects.filter(protected).count() != manual_count:
                raise CommandError('Manual-record invariant failed; the archive transaction has been rolled back.')
        self.stdout.write(json.dumps({'protected_original_manual_records': manual_count, 'archived_candidates' if options['apply'] else 'eligible_candidates': len(eligible), 'snapshots_retained': bool(options['apply'])}))
