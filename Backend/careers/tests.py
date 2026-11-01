from datetime import date, timedelta
from unittest import mock

from django.core.management import call_command
from django.test import TestCase
from rest_framework.test import APIClient

from accounts.models import User
from careers.models import Scholarship
from careers.scholarship_status import (
    CLOSED,
    CLOSING_SOON,
    CLOSING_SOON_DAYS,
    OPEN,
    UNKNOWN,
    UPCOMING,
    compute_status,
    days_remaining,
    next_deadline,
)

TODAY = date(2026, 9, 26)


def make(**kwargs):
    return Scholarship(title=kwargs.pop('title', 'Test Scholarship'), **kwargs)


class ScholarshipStatusTests(TestCase):
    def test_open_when_deadline_far_away(self):
        s = make(deadline=TODAY + timedelta(days=CLOSING_SOON_DAYS + 1))
        self.assertEqual(compute_status(s, TODAY), OPEN)

    def test_closing_soon_inside_window_including_today(self):
        self.assertEqual(compute_status(make(deadline=TODAY + timedelta(days=CLOSING_SOON_DAYS)), TODAY), CLOSING_SOON)
        s = make(deadline=TODAY)
        self.assertEqual(compute_status(s, TODAY), CLOSING_SOON)
        self.assertEqual(days_remaining(s, TODAY), 0)

    def test_closed_once_deadline_passed(self):
        s = make(deadline=TODAY - timedelta(days=1))
        self.assertEqual(compute_status(s, TODAY), CLOSED)
        self.assertEqual(days_remaining(s, TODAY), -1)

    def test_upcoming_before_opening_date(self):
        s = make(opening_date=TODAY + timedelta(days=5), deadline=TODAY + timedelta(days=40))
        self.assertEqual(compute_status(s, TODAY), UPCOMING)

    def test_unknown_without_deadline_unless_rolling(self):
        self.assertEqual(compute_status(make(), TODAY), UNKNOWN)
        self.assertEqual(compute_status(make(is_rolling=True), TODAY), OPEN)

    def test_admin_override_closes_early(self):
        s = make(deadline=TODAY + timedelta(days=60), status_override='closed')
        self.assertEqual(compute_status(s, TODAY), CLOSED)

    def test_rounds_use_next_upcoming_round_then_close(self):
        s = make(
            deadline=date(2027, 1, 15),
            deadline_rounds=[{'label': 'Early', 'date': '2026-10-15'}, {'label': 'Regular', 'date': '2027-01-15'}],
        )
        self.assertEqual(next_deadline(s, TODAY), date(2026, 10, 15))
        self.assertEqual(next_deadline(s, date(2026, 10, 16)), date(2027, 1, 15))
        self.assertEqual(compute_status(s, date(2027, 1, 16)), CLOSED)


class ScholarshipApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin = User.objects.create_user(email='admin@example.com', password='pw-12345678', role='admin')
        self.youth = User.objects.create_user(email='youth@example.com', password='pw-12345678', role='youth')
        self.scholarship = Scholarship.objects.create(
            title='Listed Scholarship',
            deadline=date.today() + timedelta(days=30),
            study_levels=['undergraduate'],
            needs_review=True,
            review_note='internal note',
        )

    def test_public_list_is_unpaginated_with_computed_fields_and_no_admin_fields(self):
        response = self.client.get('/api/scholarships/')
        self.assertEqual(response.status_code, 200)
        self.assertIsInstance(response.data, list)
        item = response.data[0]
        self.assertEqual(item['status'], OPEN)
        self.assertEqual(item['days_remaining'], 30)
        for hidden in ('needs_review', 'review_note', 'link_status', 'link_checked_at'):
            self.assertNotIn(hidden, item)

    def test_admin_sees_review_fields(self):
        self.client.force_authenticate(self.admin)
        item = self.client.get(f'/api/scholarships/{self.scholarship.id}/').data
        self.assertTrue(item['needs_review'])
        self.assertEqual(item['review_note'], 'internal note')

    def test_non_admin_cannot_write(self):
        self.client.force_authenticate(self.youth)
        response = self.client.patch(f'/api/scholarships/{self.scholarship.id}/', {'is_featured': True}, format='json')
        self.assertEqual(response.status_code, 403)

    def test_admin_update_validates_structured_fields(self):
        self.client.force_authenticate(self.admin)
        url = f'/api/scholarships/{self.scholarship.id}/'
        bad_level = self.client.patch(url, {'study_levels': ['kindergarten']}, format='json')
        self.assertEqual(bad_level.status_code, 400)
        bad_round = self.client.patch(url, {'deadline_rounds': [{'label': 'Round 1'}]}, format='json')
        self.assertEqual(bad_round.status_code, 400)
        unverified = self.client.patch(url, {'verification_status': 'verified'}, format='json')
        self.assertEqual(unverified.status_code, 400)
        ok = self.client.patch(
            url,
            {'verification_status': 'verified', 'last_verified_at': date.today().isoformat(), 'is_featured': True},
            format='json',
        )
        self.assertEqual(ok.status_code, 200)
        self.assertTrue(ok.data['is_featured'])


class RefreshScholarshipsCommandTests(TestCase):
    def test_refresh_is_idempotent_and_verified_entries_have_sources(self):
        call_command('refresh_scholarships', stdout=mock.MagicMock())
        first_count = Scholarship.objects.count()
        call_command('refresh_scholarships', stdout=mock.MagicMock())
        self.assertEqual(Scholarship.objects.count(), first_count)
        for s in Scholarship.objects.filter(verification_status='verified'):
            self.assertTrue(s.source_url, s.title)
            self.assertIsNotNone(s.last_verified_at, s.title)
            self.assertTrue(s.study_levels, s.title)


class CheckScholarshipSourcesTests(TestCase):
    def test_flags_broken_link_without_touching_facts(self):
        s = Scholarship.objects.create(
            title='Linked', deadline=date(2026, 12, 1), application_url='https://example.org/apply',
        )
        with mock.patch(
            'careers.management.commands.check_scholarship_sources.check_url',
            return_value=('broken', None, 'HTTP 404'),
        ):
            call_command('check_scholarship_sources', stdout=mock.MagicMock())
        s.refresh_from_db()
        self.assertTrue(s.needs_review)
        self.assertEqual(s.link_status, 'broken')
        self.assertEqual(s.deadline, date(2026, 12, 1))

    def test_single_unreachable_check_does_not_flag(self):
        s = Scholarship.objects.create(title='Flaky', application_url='https://example.org/apply')
        with mock.patch(
            'careers.management.commands.check_scholarship_sources.check_url',
            return_value=('unreachable', None, 'Timeout'),
        ):
            call_command('check_scholarship_sources', stdout=mock.MagicMock())
            s.refresh_from_db()
            self.assertFalse(s.needs_review)
            call_command('check_scholarship_sources', stdout=mock.MagicMock())
        s.refresh_from_db()
        self.assertTrue(s.needs_review)

    def test_rejects_non_public_addresses(self):
        from careers.management.commands.check_scholarship_sources import UnsafeURL, _assert_public_http_url

        for url in ('http://127.0.0.1/', 'http://localhost/', 'file:///etc/passwd', 'http://10.0.0.5/x'):
            with self.assertRaises(UnsafeURL):
                _assert_public_http_url(url)


class CourseAPITests(TestCase):
    def setUp(self):
        from django.contrib.auth import get_user_model
        from accounts.models import Institution
        from careers.models import CareerPath, Course

        User = get_user_model()
        self.user = User.objects.create_user(email='youth@example.com', password='password123', role='youth')
        self.inst = Institution.objects.create(name='KNUST Test', type='university', region='Ashanti')
        self.career_path = CareerPath.objects.create(title='Engineering', trait=CareerPath.Trait.PRACTICAL)
        self.course = Course.objects.create(
            title='BSc Civil Engineering',
            institution=self.inst,
            career_path=self.career_path,
            level=Course.Level.BACHELORS,
            duration='4 Years',
            faculty='College of Engineering',
            department='Civil Engineering',
            cutoff_point='13',
            cutoff_point_year='2024/2025',
            core_requirements='Maths, English, Science',
            elective_requirements='Elective Maths, Physics, Chemistry',
            career_opportunities=[
                {
                    'job_title': 'Structural Engineer',
                    'job_description': 'Designs frameworks.',
                    'target_industries': ['Construction'],
                    'certifications_prerequisites': 'GhIE',
                }
            ],
        )

    def test_filter_courses_by_institution(self):
        self.client.force_login(self.user)
        res = self.client.get(f'/api/courses/?institution={self.inst.id}')
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(len(data), 1)
        self.assertEqual(data[0]['cutoff_point'], '13')
        self.assertEqual(data[0]['faculty'], 'College of Engineering')
        self.assertEqual(len(data[0]['career_opportunities']), 1)
        self.assertEqual(data[0]['career_opportunities'][0]['job_title'], 'Structural Engineer')

