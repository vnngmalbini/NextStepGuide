"""Diagnostic output intentionally omits exception messages, source lines and credentials."""
import json
import traceback
from collections import Counter
from django.core.management.base import BaseCommand
from programme_imports.models import ImportJob, InstitutionSource
from programme_imports.runner import discover_missing
from programme_imports.models import ProgrammeRecord, ImportIssue
from careers.models import CareerPath


class Command(BaseCommand):
    def handle(self, *args, **options):
        try:
            jobs = ImportJob.objects.all()
            self.stdout.write(json.dumps({'reasons': dict(Counter(jobs.values_list('reason', flat=True)))}))
            self.stdout.write(json.dumps({'generic_paths': CareerPath.objects.filter(title='Institution programme listings').count(), 'issues': dict(Counter(ImportIssue.objects.values_list('kind', flat=True))), 'imported_titles': list(ProgrammeRecord.objects.select_related('course', 'institution').values_list('institution__name', 'course__title')[:45])}))
            self.stdout.write(json.dumps({'storage_failures': list(ImportIssue.objects.filter(kind='candidate_storage_failed', resolved=False).values('message', 'source_url')[:15])}))
        except Exception as error:
            self.stdout.write(json.dumps({'exception_type': type(error).__name__, 'locations': [dict(file=frame.filename.replace('\\', '/').split('/Dera/')[-1], line=frame.lineno, function=frame.name) for frame in traceback.extract_tb(error.__traceback__)]}))
