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

