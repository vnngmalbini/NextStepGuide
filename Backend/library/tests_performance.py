from django.db import connection
from django.test import TestCase
from django.test.utils import CaptureQueriesContext
from rest_framework.test import APIClient

from library.models import FreeBook


class FreeBookListPerformanceTests(TestCase):
    def test_list_does_not_load_whole_books(self):
        FreeBook.objects.create(gutenberg_id=1, title='A book', author='Someone', cached_text='Page. ' * 1000)
        with CaptureQueriesContext(connection) as queries:
            response = APIClient().get('/api/free-books/')
        self.assertEqual(response.data[0]['title'], 'A book')
        self.assertFalse(any('cached_text' in query['sql'] for query in queries))
