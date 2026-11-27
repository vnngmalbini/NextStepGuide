import json
from pathlib import Path
from django.core.management.base import BaseCommand, CommandError
from programme_imports.models import ImportRun, ImportJob, Status
from programme_imports.runner import create_run, run_summary


class Command(BaseCommand):
    help = 'Queue all database institutions (not an API page), one institution, or export a credential-free run report.'

    def add_arguments(self, parser):
        parser.add_argument('--institution')
        parser.add_argument('--max-pages', type=int, default=20)
        parser.add_argument('--refresh', action='store_true')
        parser.add_argument('--report-run')
        parser.add_argument('--output')
        parser.add_argument('--retry-run')

    def handle(self, *args, **options):
        try:
            if options['retry_run']:
                count = ImportJob.objects.filter(run_id=options['retry_run'], status=Status.FAILED).update(status=Status.PENDING, reason='', state={}, finished_at=None)
                self.stdout.write(f'Requeued {count} failed institutions; completed institutions were preserved.')
            elif options['report_run']:
                run = ImportRun.objects.get(pk=options['report_run'])
                report = run_summary(run)
                report['institutions'] = list(run.jobs.values('institution_id', 'institution__name', 'status', 'counts', 'reason'))
                if options['output']:
                    target = Path(options['output'])
                    target.parent.mkdir(parents=True, exist_ok=True)
                    target.write_text(json.dumps(report, default=str, indent=2) + '\n', encoding='utf-8')
                self.stdout.write(json.dumps({key: value for key, value in report.items() if key != 'institutions'}, default=str))
            else:
                run = create_run([options['institution']] if options['institution'] else None,
                                 max_pages=options['max_pages'], refresh=options['refresh'])
                self.stdout.write(json.dumps(run_summary(run)))
        except Exception:
            raise CommandError('Programme import command failed. Inspect configuration and admin run history; sensitive exception details have been withheld.') from None
