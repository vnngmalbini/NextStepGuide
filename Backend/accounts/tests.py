from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse

User = get_user_model()


class RegistrationTests(TestCase):
    def test_register_creates_active_user_without_verification_email(self):
        payload = {
            'email': 'newuser@example.com',
            'phone': '0500000000',
            'password': 'StrongPass123',
            'role': 'youth',
            'full_name': 'New User',
            'date_of_birth': '2008-01-01',
            'region': 'Ashanti',
            'district': 'Kumasi',
            'education_level': 'shs',
            'gender': 'female',
        }

        response = self.client.post(reverse('auth-register'), payload, content_type='application/json')

        self.assertEqual(response.status_code, 201)
        user = User.objects.get(email='newuser@example.com')
        self.assertTrue(user.is_active)


class InstitutionAPITests(TestCase):
    def setUp(self):
        from accounts.models import Institution
        self.user = User.objects.create_user(email='youth@example.com', password='password123', role='youth')
        self.inst = Institution.objects.create(
            name='Test University of Technology',
            type='university',
            region='Greater Accra',
            location='Accra',
            description='A leading technology university.',
            website_url='https://example.edu.gh',
            admissions_phone='+233 302 000 000',
            admissions_email='admissions@example.edu.gh',
            application_url='https://apply.example.edu.gh',
        )

    def test_list_institutions_includes_new_fields_and_course_count(self):
        self.client.force_login(self.user)
        res = self.client.get('/api/institutions/')
        self.assertEqual(res.status_code, 200)
        data = res.json()
        item = next((i for i in data if i['id'] == str(self.inst.id)), None)
        self.assertIsNotNone(item)
        self.assertEqual(item['name'], 'Test University of Technology')
        self.assertEqual(item['location'], 'Accra')
        self.assertEqual(item['website_url'], 'https://example.edu.gh')
        self.assertEqual(item['courses_count'], 0)

    def test_search_institutions(self):
        self.client.force_login(self.user)
        res = self.client.get('/api/institutions/?search=Technology')
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertTrue(any(i['id'] == str(self.inst.id) for i in data))

    def test_institution_names_are_unique_after_normalization(self):
        from accounts.models import Institution
        from accounts.serializers import InstitutionSerializer

        Institution.objects.create(name='St. Francis Xavier Senior High School', type='school')
        serializer = InstitutionSerializer(data={
            'name': 'St Francis Xavier Senior High School',
            'type': 'school',
        })

        self.assertFalse(serializer.is_valid())
        self.assertIn('name', serializer.errors)

    def test_seed_and_bulk_creation_use_normalized_names(self):
        from accounts.models import Institution

        first, created = Institution.objects.get_or_create_by_name(
            'St. Francis Xavier Senior High School',
            defaults={'type': 'school'},
        )
        duplicate, duplicate_created = Institution.objects.get_or_create_by_name(
            'St Francis Xavier Senior High School',
            defaults={'type': 'school'},
        )
        bulk_created, = Institution.objects.bulk_create(iter([
            Institution(name='Another Senior High School', type='school'),
        ]))

        self.assertTrue(created)
        self.assertFalse(duplicate_created)
        self.assertEqual(first.pk, duplicate.pk)
        self.assertEqual(bulk_created.normalized_name, 'anotherseniorhighschool')

    def test_institution_directory_orders_results_by_category(self):
        from accounts.models import Institution

        Institution.objects.create(name='Example Nursing Training College', type='nursing_training_college')
        Institution.objects.create(name='Example College of Education', type='college_of_education')

        response = self.client.get('/api/institutions/?view=directory')

        self.assertEqual(response.status_code, 200)
        types = [institution['type'] for institution in response.json()['results']]
        self.assertEqual(types, sorted(types))

    def test_tertiary_fee_summary_and_full_categories(self):
        from datetime import date
        from unittest.mock import patch
        from accounts.models import AdmissionApplicationFee
        from accounts.application_fees import reviewed_fees

        self.inst.name = 'University of Ghana'
        self.inst.save()
        checked_on, keys = reviewed_fees()
        for name, intake, category, amount, currency, source, portal, notes in keys:
            if name == self.inst.name and category.startswith('Undergraduate'):
                AdmissionApplicationFee.objects.create(
                    institution=self.inst, intake=intake, applicant_category=category, status='current',
                    checked_on=checked_on, source_url=source, application_url=portal, notes=notes,
                    amount=amount, currency=currency,
                )
        AdmissionApplicationFee.objects.create(
            institution=self.inst, intake='2026/2027', applicant_category='Unofficial price', status='current',
            checked_on=checked_on, source_url='https://example.edu.gh/fees', amount='987.00', currency='GHS',
        )
        with patch('accounts.application_fees.timezone.localdate', return_value=date(2026, 11, 26)):
            card = self.client.get('/api/institutions/?view=directory&type=university').json()['results'][0]
            detail = self.client.get(f'/api/institutions/{self.inst.pk}/').json()
        self.assertEqual(card['application_fee_summary'], {'status': 'available'})
        self.assertNotIn('application_fees', card)
        self.assertEqual({fee['amount'] for fee in detail['application_fees']}, {'220.00', '55.00'})
        with patch('accounts.application_fees.timezone.localdate', return_value=date(2027, 8, 1)):
            detail = self.client.get(f'/api/institutions/{self.inst.pk}/').json()
        self.assertEqual(detail['application_fees'], [])

    def test_shs_programmes_are_shared_and_numbered_entries_stay_separate(self):
        from accounts.models import Institution, SHSProgramme

        school = Institution.objects.create(name='Example Senior High', type='school', region='Central', shs_category='B')
        other_school = Institution.objects.create(name='Another Senior High', type='school', region='Central')
        titles = ['Building Construction Technology (1)', 'Building Construction Technology (2)']
        programmes = [SHSProgramme.objects.create(title=title, source_key=title.casefold()) for title in titles]
        school.shs_programmes.add(*programmes)
        elective = SHSProgramme.objects.create(title='Elective Physics', source_key='elective physics')
        school.shs_programmes.add(elective)
        other_school.shs_programmes.add(programmes[0])

        with self.assertNumQueries(5):
            response = self.client.get('/api/institutions/', {'view': 'directory', 'type': 'school', 'region': 'Central', 'search': 'Example'})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['count'], 1)
        self.assertEqual(response.json()['results'][0]['shs_programme_count'], 2)
        self.assertEqual(response.json()['results'][0]['source_backed_programme_count'], 2)
        self.assertEqual(response.json()['results'][0]['programme_preview'], titles)

        response = self.client.get(f'/api/institutions/{school.pk}/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['shs_category'], 'B')
        self.assertEqual(response.json()['shs_programme_count'], 2)
        self.assertEqual(response.json()['shs_programmes'], [*titles, elective.title])
        self.assertEqual(response.json()['shs_electives'], [elective.title])
        self.assertEqual(programmes[0].schools.count(), 2)

