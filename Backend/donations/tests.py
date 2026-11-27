from django.contrib.auth import get_user_model
from django.core import mail
from django.core.cache import cache
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from .models import Partner, PartnershipApplication

APPLY_URL = '/api/partnership-applications/'
PARTNERS_URL = '/api/partners/'


@override_settings(
    EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend',
    CONTACT_NOTIFICATION_EMAIL='team@nextstepguide.example',
    DEFAULT_FROM_EMAIL='NextStepGuide <nextstepguide-mailer@nextstepguide.example>',
)
class PartnershipApplicationTests(TestCase):
    def setUp(self):
        cache.clear()  # submissions are rate limited per IP
        self.client = APIClient()
        self.payload = {
            'full_name': 'Kofi Boateng',
            'phone': '+233 24 123 4567',
            'email': 'kofi@example.com',
            'partner_type': 'family',
            'message': 'We would like to sponsor two students.',
        }

    def test_submission_is_saved_and_team_notified(self):
        response = self.client.post(APPLY_URL, self.payload, format='json')

        self.assertEqual(response.status_code, 201)
        saved = PartnershipApplication.objects.get()
        self.assertEqual(saved.partner_type, 'family')
        self.assertEqual(saved.status, 'new')
        self.assertEqual(len(mail.outbox), 1)
        email = mail.outbox[0]
        self.assertEqual(email.to, ['team@nextstepguide.example'])
        self.assertEqual(email.reply_to, ['kofi@example.com'])
        for detail in ('Kofi Boateng', 'Family', '+233 24 123 4567', 'sponsor two students'):
            self.assertIn(detail, email.body)

    def test_family_email_has_no_organisation(self):
        self.client.post(APPLY_URL, {**self.payload, 'organisation_name': 'Stray Ltd'}, format='json')

        self.assertEqual(PartnershipApplication.objects.get().organisation_name, '')
        email = mail.outbox[0]
        self.assertNotIn('Organisation', email.body)
        self.assertNotIn('Organisation', email.alternatives[0][0])

    def test_ngo_email_shows_organisation(self):
        self.client.post(
            APPLY_URL, {**self.payload, 'partner_type': 'ngo', 'organisation_name': 'Hope Ghana'}, format='json'
        )
        self.assertIn('Organisation: Hope Ghana', mail.outbox[0].body)

    def test_ngo_requires_organisation_name(self):
        response = self.client.post(APPLY_URL, {**self.payload, 'partner_type': 'ngo'}, format='json')
        self.assertEqual(response.status_code, 400)
        self.assertIn('organisation_name', response.data)

        response = self.client.post(
            APPLY_URL, {**self.payload, 'partner_type': 'ngo', 'organisation_name': 'Hope Ghana'}, format='json'
        )
        self.assertEqual(response.status_code, 201)

    def test_invalid_type_and_phone_rejected(self):
        response = self.client.post(
            APPLY_URL, {**self.payload, 'partner_type': 'company', 'phone': 'call me'}, format='json'
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn('partner_type', response.data)
        self.assertIn('phone', response.data)

    def test_honeypot_saves_nothing(self):
        response = self.client.post(APPLY_URL, {**self.payload, 'website': 'spam.example'}, format='json')
        self.assertEqual(response.status_code, 201)
        self.assertFalse(PartnershipApplication.objects.exists())
        self.assertEqual(mail.outbox, [])

    def test_public_cannot_list_applications(self):
        self.client.post(APPLY_URL, self.payload, format='json')
        self.assertIn(self.client.get(APPLY_URL).status_code, (401, 403))


class PartnerListTests(TestCase):
    def setUp(self):
        Partner.objects.create(name='Hope Ghana', partner_type='ngo', display_order=1)
        Partner.objects.create(name='Hidden Partner', partner_type='individual', is_active=False)

    def test_public_sees_only_active_partners(self):
        response = APIClient().get(PARTNERS_URL)
        self.assertEqual(response.status_code, 200)
        results = response.data.get('results', response.data)
        self.assertEqual([p['name'] for p in results], ['Hope Ghana'])

    def test_public_cannot_create_partner(self):
        response = APIClient().post(PARTNERS_URL, {'name': 'X', 'partner_type': 'ngo'}, format='json')
        self.assertIn(response.status_code, (401, 403))

    def test_admin_sees_all_partners(self):
        admin = get_user_model().objects.create_user(email='admin@example.com', password='pw-12345678', role='admin')
        client = APIClient()
        client.force_authenticate(admin)
        results = client.get(PARTNERS_URL).data
        results = results.get('results', results)
        self.assertEqual(len(results), 2)


class ApprovalPublishesPartnerTests(TestCase):
    def make_application(self, **overrides):
        data = {'full_name': 'Kofi Boateng', 'phone': '0241234567', 'email': 'kofi@example.com', 'partner_type': 'family'}
        return PartnershipApplication.objects.create(**{**data, **overrides})

    def public_names(self):
        results = APIClient().get(PARTNERS_URL).data
        return [p['name'] for p in results.get('results', results)]

    def test_new_application_is_not_listed(self):
        self.make_application()
        self.assertEqual(self.public_names(), [])

    def test_approving_lists_partner_on_site(self):
        application = self.make_application()
        application.status = 'approved'
        application.save()

        partner = Partner.objects.get()
        self.assertEqual(partner.application, application)
        self.assertEqual(partner.partner_type, 'family')
        self.assertEqual(self.public_names(), ['Kofi Boateng'])

    def test_ngo_is_listed_under_organisation_name(self):
        application = self.make_application(partner_type='ngo', organisation_name='Hope Ghana')
        application.status = 'approved'
        application.save()
        self.assertEqual(self.public_names(), ['Hope Ghana'])

    def test_unapproving_hides_and_reapproving_keeps_staff_edits(self):
        application = self.make_application(status='approved')
        partner = Partner.objects.get()
        partner.name = 'The Boateng Family'
        partner.save()

        application.status = 'declined'
        application.save()
        self.assertEqual(self.public_names(), [])

        application.status = 'approved'
        application.save()
        self.assertEqual(Partner.objects.count(), 1)
        self.assertEqual(self.public_names(), ['The Boateng Family'])

    def test_admin_approve_action(self):
        admin_user = get_user_model().objects.create_superuser(
            email='admin@example.com', password='pw-12345678', role='admin'
        )
        application = self.make_application()
        self.client.force_login(admin_user)
        response = self.client.post(
            '/admin/donations/partnershipapplication/',
            {'action': 'approve', '_selected_action': [str(application.pk)]},
        )
        self.assertEqual(response.status_code, 302)
        application.refresh_from_db()
        self.assertEqual(application.status, 'approved')
        self.assertEqual(self.public_names(), ['Kofi Boateng'])
