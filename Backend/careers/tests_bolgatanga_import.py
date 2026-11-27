from io import StringIO
from django.core.management import call_command
from django.test import TestCase
from accounts.models import Institution


class BolgatangaImportTests(TestCase):
    def setUp(self):
        self.institution = Institution.objects.create(name='Bolgatanga Technical University', type='technical_university', region='Upper East')
        call_command('import_bolgatanga_programs', stdout=StringIO())

    def test_routes_levels_and_missing_cutoffs_are_preserved(self):
        courses = self.institution.courses.all()
        self.assertEqual(courses.count(), 57)
        self.assertEqual(courses.filter(level='bachelors').count(), 35)
        self.assertEqual(courses.filter(level='masters').count(), 5)
        self.assertEqual(courses.filter(level='hnd').count(), 17)
        self.assertFalse(courses.exclude(cutoff_point='').exists())
        self.assertEqual(courses.get(title='BSc Computerized Accounting').duration, '4 Years')
        self.assertEqual(courses.get(title='BSc Computerized Accounting (Weekend Top-up)').duration, '')

    def test_evening_options_and_postgraduate_requirements_survive(self):
        hnd = self.institution.courses.get(title='HND Accountancy')
        self.assertIn('Evening option: Bukere Campus', hnd.additional_requirements)
        self.assertEqual(hnd.level, 'hnd')
        masters = self.institution.courses.get(title='MSc in Animal Science')
        self.assertEqual(masters.duration, '2 Years')
        self.assertIn('1,500 words', masters.entry_requirements)
        self.assertIn('two signed and sealed referee reports', masters.entry_requirements)

    def test_repeat_import_does_not_duplicate_ecological_agriculture(self):
        call_command('import_bolgatanga_programs', stdout=StringIO())
        self.assertEqual(self.institution.courses.count(), 57)
        self.assertEqual(self.institution.courses.filter(title='BTech Ecological Agriculture').count(), 1)
