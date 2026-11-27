from io import StringIO

from django.core.management import call_command
from django.test import TestCase

from accounts.models import Institution
from careers.models import Course


class ATUImportTests(TestCase):
    def setUp(self):
        self.institution = Institution.objects.create(name='Accra Technical University', type='technical_university', region='Greater Accra')
        call_command('import_atu_programs', stdout=StringIO())

    def test_all_listings_are_imported_without_estimated_selection_cutoffs(self):
        courses = self.institution.courses.all()
        self.assertEqual(courses.count(), 52)
        self.assertFalse(courses.exclude(cutoff_point='').exists())
        computer = courses.get(title='BTech Computer Science')
        self.assertIn('36 or better', computer.entry_requirements)
        self.assertIn('24 or better', computer.entry_requirements)
        self.assertEqual(computer.cutoff_source_kind, 'publisher')

    def test_misclassified_routes_are_corrected(self):
        for title in ('BTech Banking and Finance (Top-up)', 'BTech Building Technology (Top-up)'):
            course = self.institution.courses.get(title=title)
            self.assertEqual(course.duration, '2 Years')
            self.assertIn('HND', course.entry_requirements)
        logistics = self.institution.courses.get(title='Diploma in Logistics and Transport (DILT)')
        self.assertEqual(logistics.duration, '2 semesters')
        self.assertIn('Professional', logistics.entry_requirements)

    def test_combined_computing_label_is_split_and_rerun_is_idempotent(self):
        self.assertTrue(self.institution.courses.filter(title='BTech Computer Science').exists())
        self.assertTrue(self.institution.courses.filter(title='BTech Informatics').exists())
        call_command('import_atu_programs', stdout=StringIO())
        self.assertEqual(self.institution.courses.count(), 52)
