from django.test import TestCase
from django.db import connection
from django.test.utils import CaptureQueriesContext
from rest_framework.test import APIClient
from accounts.models import Institution
from careers.models import Career, CareerPath, Course, ProgrammeCareerPathway
from django.utils import timezone


class CareerCataloguePerformanceTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        field = CareerPath.objects.create(title='Technology', trait='TECH')
        institution = Institution.objects.create(name='Test institution', type='university')
        field.institutions.add(institution)
        courses = [Course.objects.create(title=f'Course {i}', institution=institution, career_path=field, description='Course description ' * 40) for i in range(3)]
        for i in range(36):
            career = Career.objects.create(title=f'Career {i:02}', career_path=field, summary='Summary ' * 20, day_to_day='Detailed work ' * 80)
            ProgrammeCareerPathway.objects.bulk_create([
                ProgrammeCareerPathway(course=course, career=career, checked_on=timezone.localdate(),
                                       source_url='https://example.edu.gh/course', evidence='A documented pathway.')
                for course in courses
            ])

    def test_compact_pagination_and_detail_contract(self):
        client = APIClient()
        with CaptureQueriesContext(connection) as baseline:
            full = client.get('/api/careers/')
        baseline_queries = len(baseline)
        with CaptureQueriesContext(connection) as optimized:
            cards = client.get('/api/careers/?view=cards&page=1')
        optimized_queries = len(optimized)
        self.assertEqual(full.status_code, 200)
        self.assertEqual(cards.status_code, 200)
        self.assertEqual(cards.data['count'], 36)
        self.assertEqual(len(cards.data['results']), 18)
        self.assertEqual(optimized_queries, 2)
        self.assertNotIn('courses', cards.data['results'][0])
        detail = client.get(f"/api/careers/{cards.data['results'][0]['id']}/")
        self.assertEqual(len(detail.data['courses']), 3)
        second = client.get('/api/careers/?view=cards&page=2')
        self.assertTrue(set(x['id'] for x in cards.data['results']).isdisjoint(x['id'] for x in second.data['results']))
        old_bytes = len(full.content)
        new_bytes = len(cards.content)
        self.assertLess(new_bytes, old_bytes / 2)
        print(f'CAREER BENCHMARK (36 careers, 3 courses each): full={old_bytes} bytes/{baseline_queries} queries; cards={new_bytes} bytes/{optimized_queries} queries')

    def test_programme_directory_keeps_filters_and_hides_unsupported_cutoffs(self):
        course = Course.objects.get(title='Course 0')
        course.cutoff_point = '15'
        course.save(update_fields=['cutoff_point'])
        client = APIClient()
        filter_query = {'view': 'directory', 'search': 'Course 0 Test institution'}
        detail_page = client.get('/api/courses/', filter_query)
        summary = client.get('/api/courses/', {**filter_query, 'summary': 1})
        self.assertEqual(summary.status_code, 200)
        self.assertEqual(summary.data['count'], 1)
        item = summary.data['results'][0]
        self.assertEqual(item['id'], detail_page.data['results'][0]['id'])
        self.assertEqual(item['institution_name'], 'Test institution')
        self.assertEqual(item['cutoff_point'], '')
        self.assertLess(len(summary.content), len(detail_page.content))
        self.assertEqual(client.get(f"/api/courses/{item['id']}/").status_code, 200)

    def test_programme_directory_does_not_query_per_course(self):
        with CaptureQueriesContext(connection) as queries:
            response = APIClient().get('/api/courses/?view=directory&summary=1')
        self.assertEqual(len(response.data['results']), 3)
        # Count, courses, career links and careers, however many courses there are.
        self.assertLessEqual(len(queries), 4)

    def test_quiz_keeps_matching_records_and_uses_fewer_queries(self):
        client = APIClient()
        with CaptureQueriesContext(connection) as original:
            full = client.get('/api/career-paths/?trait=TECH')
        with CaptureQueriesContext(connection) as compact:
            quiz = client.get('/api/career-paths/?trait=TECH&view=quiz')
        self.assertEqual(quiz.status_code, 200)
        self.assertEqual(len(quiz.data), 1)
        for key in ['institutions', 'careers', 'courses']:
            self.assertEqual([item['id'] for item in quiz.data[0][key]], [item['id'] for item in full.data[0][key]])
        self.assertLess(len(quiz.content), len(full.content))
        self.assertLess(len(compact), len(original))
        print(f'QUIZ BENCHMARK: full={len(full.content)} bytes/{len(original)} queries; quiz={len(quiz.content)} bytes/{len(compact)} queries')
