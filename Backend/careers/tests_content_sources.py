from django.test import SimpleTestCase

from careers.models import Course
from careers.serializers import CourseSerializer, CourseMiniSerializer


class AdmissionSourceTests(SimpleTestCase):
    def test_public_nested_response_withholds_unsupported_cutoff(self):
        from accounts.models import Institution
        course = Course(title='Example', institution=Institution(name='Example'), cutoff_point='12', cutoff_point_year='2024/2025')
        data = CourseMiniSerializer(course).data
        self.assertEqual(data['cutoff_point'], '')
        self.assertEqual(data['cutoff_point_year'], '')

    def test_documented_cutoff_remains_visible(self):
        from accounts.models import Institution
        course = Course(title='Example', institution=Institution(name='Example'), cutoff_point='12', cutoff_source_kind='document', cutoff_source_name='Example PDF')
        self.assertEqual(CourseMiniSerializer(course).data['cutoff_point'], '12')

    def test_admin_can_inspect_values_awaiting_review(self):
        from types import SimpleNamespace
        from accounts.models import Institution
        course = Course(title='Example', institution=Institution(name='Example'), cutoff_point='12')
        context = {'request': SimpleNamespace(user=SimpleNamespace(role='admin'))}
        self.assertEqual(CourseMiniSerializer(course, context=context).data['cutoff_point'], '12')

    def test_existing_records_default_to_unrecorded(self):
        self.assertEqual(Course().cutoff_source_kind, 'unrecorded')

    def test_changing_cutoff_clears_old_evidence(self):
        course = Course(cutoff_point='12', cutoff_point_year='2024/2025', cutoff_source_kind='document', cutoff_source_name='Old PDF')
        values = CourseSerializer(instance=course).validate({'cutoff_point': '10'})
        self.assertEqual(values['cutoff_source_kind'], 'unrecorded')
        self.assertEqual(values['cutoff_source_name'], '')

    def test_year_change_also_clears_old_evidence(self):
        course = Course(cutoff_point='12', cutoff_point_year='2024/2025', cutoff_source_kind='document', cutoff_source_name='Old PDF')
        values = CourseSerializer(instance=course).validate({'cutoff_point_year': '2026/2027'})
        self.assertEqual(values['cutoff_source_kind'], 'unrecorded')

    def test_explicit_replacement_source_is_retained(self):
        course = Course(cutoff_point='12')
        values = CourseSerializer(instance=course).validate({'cutoff_point': '10', 'cutoff_source_kind': 'document', 'cutoff_source_name': 'New PDF'})
        self.assertEqual(values['cutoff_source_name'], 'New PDF')

    def test_named_evidence_required_for_source_claim(self):
        from rest_framework.exceptions import ValidationError
        with self.assertRaises(ValidationError):
            CourseSerializer().validate({'cutoff_source_kind': 'document'})

    def test_publisher_requires_secure_source_link(self):
        from rest_framework.exceptions import ValidationError
        with self.assertRaises(ValidationError):
            CourseSerializer().validate({'cutoff_source_kind': 'publisher', 'cutoff_source_name': 'Publisher'})

    def test_full_and_nested_courses_expose_source_metadata(self):
        for serializer in (CourseSerializer(), CourseMiniSerializer()):
            self.assertIn('cutoff_source_kind', serializer.fields)
            self.assertIn('cutoff_source_url', serializer.fields)
