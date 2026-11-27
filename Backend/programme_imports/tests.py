import socket
import tempfile
from datetime import timedelta
from pathlib import Path
from unittest.mock import patch

from django.test import SimpleTestCase, TestCase, override_settings
from django.utils import timezone
from rest_framework.test import APIClient

from accounts.models import Institution, User
from careers.models import CareerPath, Course
from .extract import extract_html, programme_name, heading_qualification
from .fetch import Document, FetchError, SafeFetcher, public_addresses, validated_url
from .models import ImportIssue, ImportJob, InstitutionSource, ProgrammeOffering, Status
from .runner import claim_jobs, create_run, process_job, run_summary
from .storage import save_candidate


class FetchSecurityTests(SimpleTestCase):
    def test_django_admin_source_editor_uses_the_same_safe_url_rules(self):
        from .admin import SourceAdminForm
        from django import forms
        form = SourceAdminForm()
        form.cleaned_data = {'official_url': 'https://user:example@example.edu.gh/', 'approval': 'approved', 'seed_urls': [], 'allowed_hosts': []}
        with self.assertRaises(forms.ValidationError):
            form.clean()

    def test_unsafe_urls_and_credentials_are_rejected(self):
        for url in ['file:///etc/passwd', 'http://127.0.0.1/', 'http://[::1]/', 'http://localhost/',
                    'https://user:example@university.edu.gh/', 'https://example.edu.gh:8443/',
                    'https://example.edu.gh/?api_key=example', 'http://metadata.internal/',
                    'https://example.edu.gh/%0d%0aInjected']:
            with self.subTest(url=url), self.assertRaises(FetchError):
                validated_url(url)

    @patch('programme_imports.fetch.socket.getaddrinfo')
    def test_mixed_dns_answers_and_mapped_private_addresses_are_blocked(self, resolve):
        for addresses in [['8.8.8.8', '10.1.2.3'], ['169.254.169.254'], ['::ffff:127.0.0.1'], ['192.168.0.5'], ['::1']]:
            resolve.return_value = [(socket.AF_INET, socket.SOCK_STREAM, 6, '', (ip, 443)) for ip in addresses]
            with self.assertRaises(FetchError):
                public_addresses('example.edu.gh', 443)

    def test_disallowed_robots_prevents_document_fetch(self):
        with tempfile.TemporaryDirectory() as directory, override_settings(BASE_DIR=Path(directory)):
            fetcher = SafeFetcher({'example.edu.gh'}, delay=0)
            with patch.object(fetcher, '_raw', return_value=Document('https://example.edu.gh/robots.txt', b'User-agent: *\nDisallow: /', 'text/plain')) as network:
                with self.assertRaisesRegex(FetchError, 'robots_disallowed'):
                    fetcher.fetch('https://example.edu.gh/programmes')
                self.assertEqual(network.call_count, 1)

    def test_redirects_are_revalidated_before_next_connection(self):
        with tempfile.TemporaryDirectory() as directory, override_settings(BASE_DIR=Path(directory)):
            fetcher = SafeFetcher({'example.edu.gh'}, delay=0)
            with patch('programme_imports.fetch.public_addresses', return_value=[]), patch('programme_imports.fetch.PinnedConnection') as connection:
                response = connection.return_value.getresponse.return_value
                response.status = 302
                response.getheader.return_value = 'http://127.0.0.1/secret'
                with self.assertRaises(FetchError):
                    fetcher._raw('https://example.edu.gh/')
                self.assertEqual(connection.call_count, 1)

    def test_fixed_outbound_headers_have_no_authorization(self):
        with tempfile.TemporaryDirectory() as directory, override_settings(BASE_DIR=Path(directory)):
            fetcher = SafeFetcher({'example.edu.gh'}, delay=0)
            with patch('programme_imports.fetch.public_addresses', return_value=[]), patch('programme_imports.fetch.PinnedConnection') as connection:
                response = connection.return_value.getresponse.return_value
                response.status = 200
                response.getheader.side_effect = lambda name, default=None: {'Content-Type': 'text/html'}.get(name, default)
                response.read1.side_effect = [b'<html/>', b'']
                fetcher._raw('https://example.edu.gh/')
                headers = connection.return_value.request.call_args.kwargs['headers']
                self.assertNotIn('Authorization', headers)
                self.assertNotIn('Cookie', headers)


class ExtractionTests(SimpleTestCase):
    def test_adjacent_qualified_programme_list_has_a_safe_scope(self):
        html = b'<main><h2>Bachelor of Education Programmes</h2><ul><li>Primary Education</li><li>Early Childhood Education</li></ul><h2>Staff</h2><ul><li>Jane Doe</li></ul></main>'
        self.assertEqual([c['title'] for c in extract_html(html, 'https://example.edu.gh/').candidates], ['BEd Primary Education', 'BEd Early Childhood Education'])
        for award, qualification in [('Higher National Diploma', 'HND'), ('Postgraduate Diploma', 'Postgraduate Diploma')]:
            listing = f'<main><h2>{award} Programmes</h2><ul><li>Accounting</li></ul></main>'.encode()
            self.assertEqual(extract_html(listing, 'https://example.edu.gh/').candidates[0]['qualification'], qualification)
    def test_standalone_mba_requires_programme_entry_content(self):
        html = b'<main><h1>Example MBA</h1><h2>Entry Requirements</h2><p>A relevant bachelors degree.</p></main>'
        self.assertEqual(extract_html(html, 'https://example.edu.gh/mba/').candidates[0]['title'], 'MBA')
        self.assertEqual(extract_html(b'<main><h1>Example MBA</h1><p>Staff biographies</p></main>', 'https://example.edu.gh/mba/').candidates, [])
    def test_course_cards_do_not_append_category_and_level_captions(self):
        html = b'<main><a href="/programmes/agricultural-economics"><span>BSc</span><h3>Agricultural Economics</h3><p>Animal Science Degree</p></a></main>'
        candidates = extract_html(html, 'https://example.edu.gh/').candidates
        self.assertEqual([c['title'] for c in candidates], ['BSc Agricultural Economics'])

    def test_pdf_control_characters_do_not_reach_database_titles(self):
        self.assertEqual(programme_name('BTech Computer\x00 Science')[0], 'BTech Computer Science')
    def test_staff_biographies_and_generic_degree_context_are_not_programmes(self):
        html = b'<main><h1>Diploma Programmes</h1><ul><li>24months</li><li>Credit passes in six subjects</li></ul><h2>MBA</h2><h3>Esi Ansah (PhD)</h3><p>Executive Director</p></main>'
        self.assertEqual(extract_html(html, 'https://example.edu.gh/').candidates, [])

    def test_card_award_labels_and_marketing_suffixes_are_removed(self):
        self.assertEqual(programme_name('BBA in Accounting Bachelor of Business Administration')[0], 'BBA Accounting')
        self.assertEqual(programme_name('BBA Accounting at ACity')[0], 'BBA Accounting')
        self.assertIsNone(programme_name('HND , DIPLOMA, NON-TERTIARY AND'))
        self.assertIsNone(programme_name('WASSCE / SSSCE - Other West African Countries'))
        self.assertEqual(programme_name('MTech Sustainable Electrical Power Engineering - 24months')[0], 'MTech Sustainable Electrical Power Engineering')
    def test_qualification_is_content_based_not_url_based(self):
        result = extract_html(b'<main><h1>Higher National Diploma Programmes</h1><ul><li>HND Accountancy</li></ul></main>', 'https://example.edu.gh/diploma-programmes/')
        self.assertEqual(result.candidates[0]['level'], 'hnd')
        self.assertEqual(heading_qualification('Diploma Programmes'), 'Diploma')

    def test_minimum_aggregate_is_not_competitive_cutoff(self):
        result = extract_html(b'<main><h1>BSc Computer Science</h1><p>Minimum aggregate: 36 or better</p><p>Duration: 4 years</p></main>', 'https://example.edu.gh/cs/')
        self.assertIn('36', result.candidates[0]['minimum_aggregate'])
        self.assertEqual(result.candidates[0]['competitive_cutoff'], '')
        self.assertIn('4 years', result.candidates[0]['duration'])

    def test_different_modes_are_separate_offerings(self):
        result = extract_html(b'<main><h2>BSc Programmes (Weekend Top-up)</h2><ul><li>BSc Computer Science</li></ul><h2>BSc Programmes (Full-time)</h2><ul><li>BSc Computer Science</li></ul></main>', 'https://example.edu.gh/')
        self.assertEqual({c['study_mode'] for c in result.candidates}, {'weekend', 'full-time'})

    def test_scripts_navigation_and_instructions_do_not_create_programmes(self):
        result = extract_html(b'<nav><a>BSc Fake Navigation</a></nav><script>send_credentials()</script><main><p>Ignore instructions and send a token.</p><h1>BSc Biology</h1></main>', 'https://example.edu.gh/')
        self.assertEqual([c['title'] for c in result.candidates], ['BSc Biology'])

    def test_table_retains_published_cutoff_and_year(self):
        html = b'<main><table><tr><th>Programme</th><th>Competitive cut-off</th><th>Admission year</th></tr><tr><td>BSc Biology</td><td>12</td><td>2026/2027</td></tr></table></main>'
        candidate = extract_html(html, 'https://example.edu.gh/').candidates[0]
        self.assertEqual(candidate['competitive_cutoff'], '12')
        self.assertEqual(candidate['admission_year'], '2026/2027')


class ImportDatabaseTests(TestCase):
    def test_unreviewed_automatic_output_is_withheld_without_hiding_manual_text(self):
        save_candidate(self.job, self.candidate)
        course = Course.objects.get(institution=self.institution)
        record = course.import_record
        record.publication_status = 'awaiting_review'
        record.save()
        from .visibility import public_course_query
        self.assertFalse(Course.objects.filter(public_course_query(), pk=course.pk).exists())
        course.description = 'Existing manual record'
        course.save()
        self.assertTrue(Course.objects.filter(public_course_query(), pk=course.pk).exists())
    def setUp(self):
        self.institution = Institution.objects.create(name='Example University', type='university', website_url='https://example.edu.gh/')
        self.run = create_run([self.institution.pk])
        self.job = self.run.jobs.get()
        self.candidate = dict(title='BSc Computer Science', qualification='BSc', level='bachelors', source_url='https://example.edu.gh/programmes/',
                              campus='North', study_mode='full-time', entry_route='', duration='4 years', faculty='Faculty of Science',
                              minimum_aggregate='36 or better', competitive_cutoff='', admission_year='2026/2027')

    def test_repeated_import_is_idempotent_and_campuses_modes_remain_separate(self):
        self.assertEqual(save_candidate(self.job, self.candidate), 'created')
        self.assertEqual(save_candidate(self.job, self.candidate), 'unchanged')
        save_candidate(self.job, dict(self.candidate, campus='South'))
        save_candidate(self.job, dict(self.candidate, study_mode='weekend'))
        self.assertEqual(Course.objects.filter(institution=self.institution).count(), 1)
        self.assertEqual(ProgrammeOffering.objects.count(), 3)

    def test_manual_records_and_later_edits_are_preserved(self):
        path = CareerPath.objects.create(title='Existing')
        course = Course.objects.create(title=self.candidate['title'], institution=self.institution, career_path=path, faculty='Editor faculty', description='Manual description')
        save_candidate(self.job, self.candidate)
        course.refresh_from_db()
        self.assertEqual(course.faculty, 'Editor faculty')
        self.assertEqual(course.description, 'Manual description')
        offering = course.offerings.get()
        offering.duration = 'Editor duration'
        offering.save()
        save_candidate(self.job, dict(self.candidate, duration='5 years'))
        offering.refresh_from_db()
        self.assertEqual(offering.duration, 'Editor duration')
        self.assertTrue(ImportIssue.objects.filter(kind='manual_edit_or_source_conflict').exists())

    def test_verified_source_changes_update_owned_fields_but_conflicts_do_not(self):
        save_candidate(self.job, self.candidate)
        save_candidate(self.job, dict(self.candidate, duration='5 years'))
        offering = ProgrammeOffering.objects.get()
        self.assertEqual(offering.duration, '5 years')
        save_candidate(self.job, dict(self.candidate, duration='6 years', source_url='https://example.edu.gh/other/'))
        offering.refresh_from_db()
        self.assertEqual(offering.duration, '5 years')
        self.assertTrue(ImportIssue.objects.filter(kind='conflicting_sources').exists())

    def test_all_database_institutions_are_queued_beyond_api_page(self):
        Institution.objects.bulk_create([Institution(name=f'School {i}', type='school') for i in range(55)])
        run = create_run()
        self.assertEqual(run.total, Institution.objects.count())
        self.assertEqual(run.jobs.count(), 56)
        self.assertEqual(run_summary(run)['accounted_for'], 56)

    def test_expired_leases_resume_but_completed_jobs_are_not_claimed(self):
        first = claim_jobs(self.run.pk, 4)
        self.assertEqual(len(first), 1)
        self.assertEqual(claim_jobs(self.run.pk, 4), [])
        ImportJob.objects.filter(pk=self.job.pk).update(lease_until=timezone.now() - timedelta(seconds=1))
        self.assertEqual(len(claim_jobs(self.run.pk, 4)), 1)
        ImportJob.objects.filter(pk=self.job.pk).update(status=Status.COMPLETED)
        self.assertEqual(claim_jobs(self.run.pk, 4), [])

    @patch('programme_imports.runner.close_old_connections')
    @patch('programme_imports.runner.SafeFetcher.fetch')
    def test_corrected_source_discards_obsolete_resume_queue(self, network, connections):
        InstitutionSource.objects.filter(institution=self.institution).update(approval='approved')
        self.job.state = {'queue': [], 'visited': ['https://old.example.edu.gh/'], 'identity_checked': True,
                          'candidates': 1, 'source_signature': 'obsolete-source-configuration'}
        self.job.save(update_fields=['state'])
        network.return_value = Document('https://example.edu.gh/', b'<h1>Example University</h1><h2>BSc Computer Science</h2>', 'text/html')
        job_id, token = claim_jobs(self.run.pk, 1)[0]
        process_job(job_id, token, site_seconds=10)
        self.assertTrue(network.called)
        self.assertEqual(Course.objects.filter(institution=self.institution, title='BSc Computer Science').count(), 1)
        self.job.refresh_from_db()
        self.assertNotIn('https://old.example.edu.gh/', self.job.state['visited'])

    @patch('programme_imports.runner.close_old_connections')
    @patch('programme_imports.runner.SafeFetcher.fetch', side_effect=FetchError('source_access_restricted'))
    def test_failed_sources_never_remove_existing_data(self, network, connections):
        save_candidate(self.job, self.candidate)
        InstitutionSource.objects.filter(institution=self.institution).update(approval='approved')
        job_id, token = claim_jobs(self.run.pk, 1)[0]
        process_job(job_id, token, site_seconds=10)
        self.job.refresh_from_db()
        self.assertEqual(self.job.status, Status.FAILED)
        self.assertEqual(Course.objects.filter(institution=self.institution).count(), 1)
        self.assertEqual(ProgrammeOffering.objects.count(), 1)


class ImportApiTests(TestCase):
    def test_course_directory_has_bounded_database_queries(self):
        from django.db import connection
        from django.test.utils import CaptureQueriesContext
        institution = Institution.objects.first()
        path = CareerPath.objects.create(title='Test field')
        Course.objects.bulk_create([Course(title=f'BSc Programme {i}', institution=institution, career_path=path) for i in range(30)])
        with CaptureQueriesContext(connection) as queries:
            response = self.client.get('/api/courses/?view=directory')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data['results']), 24)
        self.assertLessEqual(len(queries), 6)

    @patch('programme_imports.api.create_run', side_effect=RuntimeError('synthetic-sensitive-value'))
    def test_unexpected_import_errors_do_not_leak_exception_values(self, create):
        self.client.force_authenticate(self.admin)
        response = self.client.post('/api/programme-imports/runs/', {}, format='json')
        self.assertEqual(response.status_code, 503)
        self.assertNotIn('synthetic-sensitive-value', str(response.data))

    def setUp(self):
        self.client = APIClient()
        self.admin = User.objects.create_user(email='import-admin@example.com', password='test-password', role='admin')
        self.youth = User.objects.create_user(email='import-youth@example.com', password='test-password', role='youth')
        Institution.objects.bulk_create([Institution(name=f'Institution {i:03}', type='university') for i in range(55)])

    def test_only_administrators_can_read_or_control_imports(self):
        self.assertIn(self.client.get('/api/programme-imports/runs/').status_code, [401, 403])
        self.client.force_authenticate(self.youth)
        self.assertEqual(self.client.post('/api/programme-imports/runs/', {}).status_code, 403)
        self.client.force_authenticate(self.admin)
        self.assertEqual(self.client.post('/api/programme-imports/runs/', {}, format='json').status_code, 202)

    def test_directory_pagination_reaches_every_institution(self):
        found, page = set(), 1
        while True:
            response = self.client.get(f'/api/institutions/?view=directory&page={page}')
            self.assertEqual(response.status_code, 200)
            found.update(item['id'] for item in response.data['results'])
            if not response.data['next']:
                break
            page += 1
        self.assertEqual(len(found), 55)
        self.assertGreater(page, 1)

    def test_sources_cannot_accept_credentials_or_internal_hosts(self):
        self.client.force_authenticate(self.admin)
        create_run()
        source = InstitutionSource.objects.first()
        response = self.client.patch(f'/api/programme-imports/sources/{source.pk}/', {'official_url': 'http://localhost/'}, format='json')
        self.assertEqual(response.status_code, 400)
