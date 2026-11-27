from io import StringIO
from django.core.management import call_command
from django.test import TestCase
from accounts.models import Institution


class AcademicCityImportTests(TestCase):
    def setUp(self):
        self.institution = Institution.objects.create(name='Academic City University', type='university', region='Greater Accra')
        call_command('import_academic_city_programs', stdout=StringIO())

    def test_all_programs_have_links_and_no_invented_selection_cutoff(self):
        courses = self.institution.courses.all()
        self.assertEqual(courses.count(), 22)
        self.assertFalse(courses.exclude(cutoff_point='').exists())
        self.assertFalse(courses.filter(cutoff_source_url='').exists())
        self.assertEqual(courses.values('faculty').distinct().count(), 3)

    def test_qualification_thresholds_stay_distinct(self):
        accounting = self.institution.courses.get(title='BBA in Accounting')
        self.assertIn('WASSCE - 36 or better', accounting.entry_requirements)
        self.assertIn('SSSCE - 24 or better', accounting.entry_requirements)
        computing = self.institution.courses.get(title='BSc in Computer Science')
        self.assertIn('no separate aggregate is stated', computing.entry_requirements)
        self.assertNotIn('36', computing.entry_requirements)

    def test_repeat_import_does_not_duplicate(self):
        call_command('import_academic_city_programs', stdout=StringIO())
        self.assertEqual(self.institution.courses.count(), 22)
