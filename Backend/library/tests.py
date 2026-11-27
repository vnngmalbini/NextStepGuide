from django.test import TestCase
from rest_framework.test import APIClient

from accounts.models import User, YouthProfile
from library.models import LibrarianConversation, LibrarianMessage


class ReadingTrackerApiTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            email='reader@example.com',
            password='password123',
            role=User.Role.YOUTH,
        )
        YouthProfile.objects.create(user=self.user, full_name='Test Reader')
        self.client = APIClient()
        self.client.force_authenticate(self.user)

    def test_tracker_endpoints_load_for_a_youth_with_no_books(self):
        books = self.client.get('/api/my-books/')
        stats = self.client.get('/api/reading-stats/')
        challenges = self.client.get('/api/reading-challenges/')

        self.assertEqual(books.status_code, 200)
        self.assertEqual(books.data, [])
        self.assertEqual(stats.status_code, 200)
        self.assertEqual(stats.data['currently_reading'], 0)
        self.assertEqual(challenges.status_code, 200)
        self.assertEqual(challenges.data, [])


class LibrarianConversationResetTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            email='librarian-reader@example.com',
            password='password123',
            role=User.Role.YOUTH,
        )
        self.profile = YouthProfile.objects.create(user=self.user, full_name='Test Reader')
        self.conversation = LibrarianConversation.objects.create(youth=self.profile)
        LibrarianMessage.objects.create(
            conversation=self.conversation,
            role=LibrarianMessage.Role.USER,
            content='Please recommend a book.',
        )
        self.client = APIClient()
        self.client.force_authenticate(self.user)

    def test_reset_clears_old_messages_and_starts_with_a_welcome(self):
        response = self.client.delete('/api/librarian-messages/reset/')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['role'], LibrarianMessage.Role.ASSISTANT)
        self.assertIn('Growth Librarian', response.data['content'])
        self.assertEqual(
            list(self.conversation.messages.values_list('content', flat=True)),
            [response.data['content']],
        )

# Create your tests here.
