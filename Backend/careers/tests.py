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
            {'verification_status': 'verified', 'last_verified_at': date.today().isoformat(), 'is_featured': True, 'source_name': 'Test publisher', 'source_url': 'https://example.com/scholarship'},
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
    def test_public_does_not_publish_unsourced_cutoff(self):
        self.course.cutoff_source_kind = 'unrecorded'
        self.course.save(update_fields=['cutoff_source_kind'])
        res = self.client.get(f'/api/courses/{self.course.id}/')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()['cutoff_point'], '')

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
            cutoff_source_kind='document',
            cutoff_source_name='Test admissions document',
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
        self.assertEqual(data[0]['career_opportunities'], [])


class CourseCareerSerializationTests(TestCase):
    def test_public_career_and_programme_links_use_the_same_catalogue(self):
        from accounts.models import Institution
        from careers.models import Career, CareerPath, Course, ProgrammeCareerPathway
        from django.utils import timezone
        from programme_imports.models import ProgrammeRecord

        institution = Institution.objects.create(name='Pathways University', type='university')
        field = CareerPath.objects.create(title='Technology & Computing')
        engineer = Career.objects.create(career_path=field, title='Software Engineer')
        analyst = Career.objects.create(career_path=field, title='Data Analyst')
        mapped = Course.objects.create(
            title='Bachelor of Science in Computer Science', level=Course.Level.BACHELORS,
            institution=institution, career_path=field,
        )
        aliased = Course.objects.create(
            title='Diploma in Web Development', level=Course.Level.DIPLOMA,
            institution=institution, career_path=field,
            career_opportunities=[{'job_title': 'Full-Stack Web Developer'}, {'job_title': 'Web Editor'}],
        )
        aliased.careers.add(engineer)
        unmatched = Course.objects.create(
            title='MSc Computer Science', level=Course.Level.MASTERS,
            institution=institution, career_path=field,
        )
        pending = Course.objects.create(
            title='BSc Computer Science', level=Course.Level.BACHELORS,
            institution=institution, career_path=field,
        )
        ProgrammeRecord.objects.create(
            course=pending, institution=institution, identity='pending-cs',
            qualification='BSc', last_checked_at=timezone.now(),
        )
        evidence = {
            'source_url': 'https://example.edu.gh/programme',
            'checked_on': timezone.localdate(),
            'evidence': 'The programme lists this career pathway.',
            'requirement': 'Complete professional registration before practice.',
            'requirement_url': 'https://example.gov.gh/registration',
        }
        for course, role in [(mapped, engineer), (mapped, analyst), (pending, engineer)]:
            ProgrammeCareerPathway.objects.create(course=course, career=role, **evidence)

        response = self.client.get(f'/api/courses/?institution={institution.id}')
        self.assertEqual(response.status_code, 200)
        courses = {course['id']: course for course in response.json()}
        self.assertEqual({role['id'] for role in courses[str(mapped.id)]['careers']}, {str(engineer.id), str(analyst.id)})
        self.assertEqual(courses[str(unmatched.id)]['careers'], [])
        self.assertEqual(courses[str(aliased.id)]['careers'], [])
        self.assertEqual(courses[str(aliased.id)]['career_opportunities'], [])
        self.assertEqual(courses[str(mapped.id)]['careers'][0]['requirement_url'], evidence['requirement_url'])

        response = self.client.get(f'/api/courses/?view=directory&summary=1&institution={institution.id}')
        self.assertEqual(response.status_code, 200)
        self.assertEqual({course['id'] for course in response.json()['results']}, set(courses))
        summary = next(course for course in response.json()['results'] if course['id'] == str(mapped.id))
        self.assertEqual(summary['careers'], courses[str(mapped.id)]['careers'])

        response = self.client.get(f'/api/careers/{engineer.id}/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual({course['id'] for course in response.json()['courses']}, {str(mapped.id)})

    def test_directory_programme_includes_linked_career_paths(self):
        from accounts.models import Institution
        from careers.models import Career, CareerPath, Course, ProgrammeCareerPathway
        from careers.serializers import CourseDirectorySerializer, CourseMiniSerializer, QuizCourseSerializer
        from django.utils import timezone

        institution = Institution.objects.create(name='Career Link University', type='university')
        field = CareerPath.objects.create(title='Technology & Computing')
        career = Career.objects.create(career_path=field, title='Software Engineer')
        course = Course.objects.create(title='BSc Computer Science', institution=institution, career_path=field)
        ProgrammeCareerPathway.objects.create(
            course=course, career=career, checked_on=timezone.localdate(),
            source_url='https://example.edu.gh/computing', evidence='Software engineering is listed as a career.',
        )

        for serializer_class in (CourseDirectorySerializer, CourseMiniSerializer, QuizCourseSerializer):
            with self.subTest(serializer=serializer_class.__name__):
                result = serializer_class(course).data
                self.assertEqual(result['careers'][0]['id'], str(career.id))
                self.assertEqual(result['careers'][0]['title'], career.title)



class SeedVerifiedAdmissionsTests(TestCase):
    """The verified-admissions seed records only what its source states,
    flags rather than deletes, and is safe to run repeatedly."""

    def setUp(self):
        import json
        import tempfile
        from accounts.models import Institution
        from careers.models import CareerPath, Course
        self.Course = Course
        inst = Institution.objects.create(name='Test University', type='university')
        path = CareerPath.objects.create(title='Health')
        self.course = Course.objects.create(title='BSc Test Nutrition', institution=inst, career_path=path)
        self.bad = Course.objects.create(title='BSc TEST Agg. 18', institution=inst, career_path=path)
        self.renamed = Course.objects.create(title='MBChB Agg. 9', institution=inst, career_path=path)
        self.data = {
            'sources': {'doc': {'name': 'Official admissions document', 'url': 'https://example.edu/doc.pdf',
                                'academic_year': '2025/2026', 'retrieved': '2026-12-06'}},
            'records': [
                {'institution': 'Test University', 'match_title': 'BSc Test Nutrition', 'source': 'doc',
                 'cutoff_point': '14 or better', 'cutoff_point_system': 'WASSCE aggregate',
                 'unverified_fields': ['tuition_fee'], 'notes': 'Quoted from the document.'},
                {'institution': 'Test University', 'match_title': 'MBChB Agg. 9', 'set_title': 'MBChB Medicine',
                 'source': 'doc', 'cutoff_point': '09 or better'},
                {'institution': 'Test University', 'match_title': 'Not In Database', 'source': 'doc',
                 'cutoff_point': '20'},
            ],
            'flags': [{'institution': 'Test University', 'match_title': 'BSc TEST Agg. 18', 'source': 'doc',
                       'status': 'conflicting', 'notes': 'Title figure contradicts the source.'}],
        }
        self.tmp = tempfile.NamedTemporaryFile('w', suffix='.json', delete=False)
        json.dump(self.data, self.tmp)
        self.tmp.close()

    def run_seed(self, *extra):
        from io import StringIO
        out = StringIO()
        call_command('seed_verified_admissions', '--data', self.tmp.name, *extra, stdout=out)
        return out.getvalue()

    def test_applies_verified_values_with_source_and_year(self):
        self.run_seed()
        self.course.refresh_from_db()
        self.assertEqual(self.course.cutoff_point, '14 or better')
        self.assertEqual(self.course.cutoff_point_year, '2025/2026')
        self.assertEqual(self.course.cutoff_source_kind, 'publisher')
        self.assertEqual(self.course.cutoff_source_url, 'https://example.edu/doc.pdf')
        self.assertEqual(self.course.verification_status, 'verified')
        self.assertEqual(self.course.unverified_fields, ['tuition_fee'])
        self.assertEqual(self.course.tuition_fee, '')

    def test_renames_and_flags_without_deleting(self):
        self.run_seed()
        self.renamed.refresh_from_db()
        self.bad.refresh_from_db()
        self.assertEqual(self.renamed.title, 'MBChB Medicine')
        self.assertEqual(self.bad.verification_status, 'conflicting')
        self.assertEqual(self.bad.cutoff_point, '')
        self.assertEqual(self.Course.objects.count(), 3)

    def test_is_idempotent(self):
        first = self.run_seed()
        second = self.run_seed()
        self.assertIn('3 course(s) changed', first)
        # Renamed records are still recognised; only the genuinely missing one is skipped.
        self.assertIn('0 course(s) changed', second)
        self.assertIn('; 1 skipped', second)

    def test_dry_run_writes_nothing(self):
        out = self.run_seed('--dry-run')
        self.course.refresh_from_db()
        self.assertIn('DRY RUN', out)
        self.assertEqual(self.course.cutoff_point, '')

    def test_missing_programmes_are_reported_not_created(self):
        out = self.run_seed()
        self.assertIn("not found: 'Not In Database'", out)
        self.assertFalse(self.Course.objects.filter(title='Not In Database').exists())

    def test_rejects_records_without_a_valid_source(self):
        import json
        from django.core.management.base import CommandError
        self.data['sources']['doc']['url'] = 'http://insecure.example/doc.pdf'
        with open(self.tmp.name, 'w') as fh:
            json.dump(self.data, fh)
        with self.assertRaises(CommandError):
            self.run_seed()


class SeedFeesTests(SeedVerifiedAdmissionsTests):
    """Fee entries set only tuition fields and never mark the cut-off verified."""

    def setUp(self):
        super().setUp()
        import json
        self.data['records'] = []
        self.data['flags'] = []
        self.data['fees'] = [{'institution': 'Test University', 'match_title': 'BSc Test Nutrition',
                              'source': 'doc', 'tuition_fee': 'GHC 3,462.00 for 2025/26'}]
        self.data['fee_flags'] = [{'institution': 'Test University', 'match_title': 'BSc TEST Agg. 18',
                                   'source': 'doc', 'notes': 'Group not named.'}]
        with open(self.tmp.name, 'w') as fh:
            json.dump(self.data, fh)

    def test_applies_verified_values_with_source_and_year(self):
        self.run_seed()
        self.course.refresh_from_db()
        self.assertEqual(self.course.tuition_fee, 'GHC 3,462.00 for 2025/26')
        self.assertEqual(self.course.tuition_academic_year, '2025/2026')
        self.assertEqual(self.course.tuition_source_url, 'https://example.edu/doc.pdf')
        self.assertEqual(self.course.verification_status, 'unreviewed')
        self.assertEqual(self.course.cutoff_point, '')

    def test_renames_and_flags_without_deleting(self):
        self.run_seed()
        self.bad.refresh_from_db()
        self.assertEqual(self.bad.unverified_fields, ['tuition_fee'])
        self.assertEqual(self.bad.verification_status, 'unreviewed')

    def test_is_idempotent(self):
        self.run_seed()
        again = self.run_seed()
        self.assertIn('0 course(s) changed', again)
        self.assertIn('; 0 skipped', again)

    def test_missing_programmes_are_reported_not_created(self):
        pass


class SeedProgrammesAndFixesTests(TestCase):
    """Register programmes are created once; junk is hidden, never deleted."""

    def setUp(self):
        import json
        import tempfile
        from accounts.models import Institution
        from careers.models import CareerPath
        self.college = Institution.objects.create(name='Test Nursing College', type='college_of_education')
        self.junk = Institution.objects.create(name='Not A Real College', type='college_of_education')
        CareerPath.objects.create(title='Healthcare, Education & Social Services')
        data = {
            'sources': {'nmc': {'name': 'Regulator register', 'url': 'https://example.gov/register',
                                'academic_year': 'Current register', 'retrieved': '2026-12-06'}},
            'programmes': [{'institution': 'Test Nursing College', 'title': 'Diploma in Registered General Nursing',
                            'level': 'diploma', 'career_path': 'Healthcare, Education & Social Services',
                            'source': 'nmc', 'unverified_fields': ['cutoff_point', 'tuition_fee'], 'notes': 'Listed.'}],
            'institution_fixes': [
                {'name': 'Test Nursing College', 'set_type': 'nursing_training_college', 'source': 'nmc'},
                {'name': 'Not A Real College', 'hide': True, 'source': 'nmc'},
            ],
        }
        self.tmp = tempfile.NamedTemporaryFile('w', suffix='.json', delete=False)
        json.dump(data, self.tmp)
        self.tmp.close()

    def run_seed(self):
        from io import StringIO
        out = StringIO()
        call_command('seed_verified_admissions', '--data', self.tmp.name, stdout=out)
        return out.getvalue()

    def test_creates_programme_once_with_source_notes(self):
        from careers.models import Course
        self.run_seed()
        self.run_seed()
        courses = Course.objects.filter(institution=self.college)
        self.assertEqual(courses.count(), 1)
        self.assertEqual(courses[0].verification_status, 'verified')
        self.assertEqual(courses[0].unverified_fields, ['cutoff_point', 'tuition_fee'])

    def test_fixes_type_and_hides_without_deleting(self):
        from accounts.models import Institution
        self.run_seed()
        self.college.refresh_from_db()
        self.junk.refresh_from_db()
        self.assertEqual(self.college.type, 'nursing_training_college')
        self.assertFalse(self.junk.is_listed)
        self.assertTrue(Institution.objects.filter(pk=self.junk.pk).exists())

    def test_hidden_institutions_leave_public_lists(self):
        self.run_seed()
        names = [i['name'] for i in APIClient().get('/api/institutions/').json()]
        self.assertIn('Test Nursing College', names)
        self.assertNotIn('Not A Real College', names)

    def test_second_run_changes_nothing(self):
        self.run_seed()
        out = self.run_seed()
        self.assertIn('0 programme(s) created', out)
        self.assertIn('0 institution(s) changed', out)
