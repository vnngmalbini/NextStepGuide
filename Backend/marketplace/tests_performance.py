from django.test import TestCase
from rest_framework.test import APIClient

from accounts.models import Institution
from careers.models import CareerPath, Course
from marketplace.models import ApplicationForm


class ApplicationFormListPerformanceTests(TestCase):
    def test_list_does_not_query_per_form_and_keeps_the_course_count(self):
        field = CareerPath.objects.create(title='Technology', trait='TECH')
        for i in range(12):
            institution = Institution.objects.create(name=f'School {i}', type='university')
            for n in range(i % 3):
                Course.objects.create(title=f'Course {i}-{n}', institution=institution, career_path=field)
            ApplicationForm.objects.create(institution=institution, title=f'Form {i:02}')
        with self.assertNumQueries(2):
            response = APIClient().get('/api/application-forms/')
        self.assertEqual([row['institution']['courses_count'] for row in response.data], [i % 3 for i in range(12)])
