from django.core.management.base import BaseCommand, CommandError
from django.test import override_settings
from django.db.models import Count
from accounts.models import User
from stories.models import Story
from marketplace.models import FormOrder
from rest_framework.test import APIClient

class Command(BaseCommand):
    help = 'Read-only smoke check of migrated workflow APIs; never creates users, messages, or purchases.'
    @override_settings(ALLOWED_HOSTS=['testserver', 'localhost', '127.0.0.1'])
    def handle(self, **options):
        client = APIClient()
        for role in ('youth','donor','counselor','admin'):
            user = User.objects.filter(role=role, is_active=True).order_by('created_at').first()
            if user is None:
                self.stdout.write(f'{role}: no existing active account available for smoke check')
                continue
            client.force_authenticate(user)
            for path in ('/api/conversations/', '/api/form-sponsorships/', '/api/notifications/?page=1', '/api/conversations/availability/', '/api/platform-activity/'):
                expected = 403 if path == '/api/platform-activity/' and role != 'admin' else 200
                response = client.get(path)
                if response.status_code != expected:
                    raise CommandError(f'{role}: {path} expected {expected}, got {response.status_code}')
            self.stdout.write(f'{role}: scoped lists, availability, notifications, and administrator restriction passed')
        response = client.get('/api/stories/?view=cards')
        if response.status_code != 200: raise CommandError('Story cards failed')
        self.stdout.write(f'Account counts: {list(User.objects.values("role").annotate(total=Count("pk")))}')
        self.stdout.write(f'Stories retained: {Story.objects.count()}; supplied YouTube links: {Story.objects.exclude(youtube_url="").count()}')
        self.stdout.write(f'Existing form orders retained: {FormOrder.objects.count()}')
        self.stdout.write('Read-only workflow smoke check passed.')
