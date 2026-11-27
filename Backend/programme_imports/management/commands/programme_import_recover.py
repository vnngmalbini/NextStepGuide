from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone
from programme_imports.models import ImportJob, ImportIssue, ProgrammeRecord, Status
from programme_imports.runner import update_run


class Command(BaseCommand):
    help = 'Requeue an explicitly stopped run after an extractor correction; hold earlier unreviewed output without deleting records.'

    def add_arguments(self, parser):
        parser.add_argument('--run', required=True)
        parser.add_argument('--no-data-only', action='store_true', help='Only retry verified stored sources whose previous extraction found no confident programmes.')

    @transaction.atomic
    def handle(self, *args, **options):
        try:
            run_id = options['run']
            from django.db.models import Q
            affected = ImportJob.objects.filter(run_id=run_id).filter(~Q(status=Status.REVIEW) | Q(reason='no_confident_programme_data_found_review_sources_or_rendered_page', institution__programme_source__approval='stored'))
            if options['no_data_only']:
                affected = affected.filter(status=Status.REVIEW, reason='no_confident_programme_data_found_review_sources_or_rendered_page', institution__programme_source__approval='stored')
            held = ProgrammeRecord.objects.filter(publication_status='awaiting_review', institution_id__in=affected.values('institution_id'))
            for record in held.select_related('course'):
                job = affected.filter(institution_id=record.institution_id).first()
                if job:
                    ImportIssue.objects.get_or_create(job=job, institution_id=record.institution_id, course=record.course,
                        kind='extraction_quality_review', message='Earlier automatic candidate withheld pending strict programme-title revalidation. Existing manual content is preserved.')
            count = affected.count()
            affected.update(status=Status.PENDING, reason='extractor_correctness_revalidation', state={}, counts={}, lease_token=None, lease_until=None, finished_at=None)
            if not options['no_data_only']:
                ImportIssue.objects.filter(job__run_id=run_id, kind='candidate_storage_failed').update(resolved=True, resolution='Technical retry queued after extractor corrections; see subsequent attempts for the current result.')
            update_run(run_id)
            self.stdout.write(f'Requeued {count} institutions. No course or offering was deleted. Earlier automatic output remains held until it passes the corrected extractor or editorial review.')
        except Exception:
            raise CommandError('Recovery could not complete; sensitive exception details withheld.') from None
