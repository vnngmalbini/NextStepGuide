import re
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.db.models import Q
from programme_imports.models import ProgrammeRecord, ImportIssue, ImportJob


class Command(BaseCommand):
    def add_arguments(self, parser):
        parser.add_argument('--run', required=True)

    @transaction.atomic
    def handle(self, *args, **options):
        protected = Q(course__description__gt='') | Q(course__entry_requirements__gt='') | Q(course__duration__gt='') | Q(course__cutoff_source_name__gt='')
        count = 0
        for record in ProgrammeRecord.objects.select_related('course').filter(publication_status='published', created_by_import=True).exclude(protected):
            if not re.search(r'\b(?:Degree|Doctorate|Masters)$|\((?:Morning|Evening)[^)]*/[^)]*\)', record.course.title, re.I):
                continue
            job = ImportJob.objects.filter(run_id=options['run'], institution_id=record.institution_id).first()
            if not job:
                continue
            record.publication_status = 'awaiting_review'
            record.save(update_fields=['publication_status'])
            ImportIssue.objects.get_or_create(job=job, institution_id=record.institution_id, course=record.course,
                kind='extraction_quality_review', message='Card captions or session labels were included in an automatic title; candidate held for corrected-source revalidation.')
            count += 1
        self.stdout.write(f'Held {count} automatic formatting candidates. Original manual records were not modified.')
