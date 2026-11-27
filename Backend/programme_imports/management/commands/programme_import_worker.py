import time
from django.core.management.base import BaseCommand, CommandError
from programme_imports.runner import tick_schedules, work_batch
from programme_imports.models import ImportJob, Status


class Command(BaseCommand):
    help = 'Process durable programme jobs. Run --loop under your host process supervisor for scheduled refreshes.'

    def add_arguments(self, parser):
        parser.add_argument('--run')
        parser.add_argument('--batch-size', type=int, default=4)
        parser.add_argument('--workers', type=int, default=4)
        parser.add_argument('--site-seconds', type=int, default=90)
        parser.add_argument('--loop', action='store_true')
        parser.add_argument('--once', action='store_true')

    def handle(self, *args, **options):
        try:
            total = 0
            while True:
                tick_schedules()
                count = work_batch(options['run'], options['batch_size'], options['workers'], max(10, min(options['site_seconds'], 300)))
                total += count
                if count:
                    self.stdout.write(f'Processed {total} institution jobs in this worker session.')
                if not count and options['run'] and not options['once'] and ImportJob.objects.filter(run_id=options['run'], status=Status.PROCESSING).exists():
                    time.sleep(5)
                    continue
                if options['once'] or (not count and not options['loop']):
                    break
                if not count:
                    time.sleep(5)
        except KeyboardInterrupt:
            self.stdout.write('Worker stopped. Leased jobs can be reclaimed after their lease expires.')
        except Exception:
            raise CommandError('Worker stopped; queued jobs remain durable. Sensitive exception details have been withheld.') from None
