import json
from pathlib import Path
from django.core.management.base import BaseCommand, CommandError
from django.db.models import F, Q
from rest_framework.test import APIRequestFactory
from accounts.models import Institution
from accounts.views import InstitutionViewSet
from careers.models import Course
from careers.views import CourseViewSet
from programme_imports.models import ImportRun, ProgrammeRecord, ProgrammeOffering, ImportIssue
from programme_imports.runner import run_summary
from programme_imports.visibility import public_course_query
from programme_imports.storage import fingerprint
from collections import Counter


class Command(BaseCommand):
    help = 'Verify actual directory pages and database import invariants without exposing credentials.'

    def add_arguments(self, parser):
        parser.add_argument('--run', required=True)
        parser.add_argument('--output', required=True)

    def handle(self, *args, **options):
        try:
            run = ImportRun.objects.get(pk=options['run'])
            factory, found, page = APIRequestFactory(), set(), 1
            while True:
                request = factory.get(f'/api/institutions/?view=directory&page={page}', HTTP_HOST='localhost')
                response = InstitutionViewSet.as_view({'get': 'list'})(request)
                if response.status_code != 200:
                    raise ValueError()
                found.update(item['id'] for item in response.data['results'])
                if not response.data['next']:
                    break
                page += 1
                if page > 1000:
                    raise ValueError()
            expected = set(map(str, Institution.objects.values_list('pk', flat=True)))
            programme_ids, programme_page = set(), 1
            while True:
                request = factory.get(f'/api/courses/?view=directory&page={programme_page}', HTTP_HOST='localhost')
                response = CourseViewSet.as_view({'get': 'list'})(request)
                if response.status_code != 200:
                    raise ValueError()
                programme_ids.update(item['id'] for item in response.data['results'])
                if not response.data['next']:
                    break
                programme_page += 1
                if programme_page > 1000:
                    raise ValueError()
            published = ProgrammeRecord.objects.filter(publication_status='published').select_related('course')
            published_ids = {str(record.course_id) for record in published}
            canonical = Counter((str(record.institution_id), fingerprint(record.course.title, record.qualification)) for record in published)
            offering_keys = Counter((str(item.course_id), fingerprint(item.campus, item.study_mode, item.entry_route)) for item in ProgrammeOffering.objects.filter(course__import_record__publication_status='published'))
            protected = Q(description__gt='') | Q(entry_requirements__gt='') | Q(duration__gt='') | Q(cutoff_source_name__gt='')
            summary = run_summary(run)
            summary['verification'] = {
                'database_institutions': len(expected), 'institutions_reached_through_public_pages': len(found),
                'public_directory_pages_checked': page, 'all_institutions_accessible': found == expected,
                'all_institutions_accounted_for': run.jobs.count() == run.total,
                'public_programme_directory_pages_checked': programme_page,
                'all_published_imports_in_public_programme_directory': published_ids <= programme_ids,
                'duplicate_current_imported_programme_identities': sum(value - 1 for value in canonical.values() if value > 1),
                'duplicate_current_offering_identities': sum(value - 1 for value in offering_keys.values() if value > 1),
                'incorrect_institution_links': ProgrammeRecord.objects.exclude(institution_id=F('course__institution_id')).count(),
                'protected_original_manual_records': Course.objects.filter(protected).count(),
                'public_programme_records': Course.objects.filter(public_course_query()).count(),
                'new_published_programmes': ProgrammeRecord.objects.filter(publication_status='published', created_by_import=True).count(),
                'existing_programmes_linked_or_enriched': ProgrammeRecord.objects.filter(publication_status='published', created_by_import=False).count(),
                'published_offerings': ProgrammeOffering.objects.filter(course__import_record__publication_status='published').count(),
                'held_candidate_records': ProgrammeRecord.objects.filter(publication_status='awaiting_review').count(),
                'archived_automatic_candidate_snapshots': ImportIssue.objects.filter(kind='quarantined_automatic_candidate').count(),
                'unresolved_storage_failures': ImportIssue.objects.filter(kind='candidate_storage_failed', resolved=False).count(),
            }
            summary['institutions'] = list(run.jobs.values('institution_id', 'institution__name', 'status', 'counts', 'reason'))
            target = Path(options['output'])
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(json.dumps(summary, default=str, indent=2) + '\n', encoding='utf-8')
            self.stdout.write(json.dumps({key: value for key, value in summary.items() if key != 'institutions'}, default=str))
        except Exception:
            raise CommandError('Verification could not finish; sensitive exception details withheld. Database records were not deleted.') from None
