from datetime import timedelta
from django.test import TestCase, override_settings
from django.utils import timezone
from rest_framework.test import APIClient
from accounts.models import User, Institution, Notification
from marketplace.models import ApplicationForm
from .models import Conversation, ExpertPresence, FormSponsorship, Activity

@override_settings(PASSWORD_HASHERS=['django.contrib.auth.hashers.MD5PasswordHasher'])
class WorkflowTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.youth = User.objects.create_user('youth@example.com', 'password123', role='youth')
        self.other = User.objects.create_user('other@example.com', 'password123', role='youth')
        self.donor = User.objects.create_user('donor@example.com', 'password123', role='donor')
        self.donor2 = User.objects.create_user('donor2@example.com', 'password123', role='donor')
        self.expert = User.objects.create_user('expert@example.com', 'password123', role='counselor', is_staff=True)
        self.unapproved = User.objects.create_user('unapproved@example.com', 'password123', role='counselor')
        self.admin = User.objects.create_user('admin@example.com', 'password123', role='admin', is_staff=True)
        self.form = ApplicationForm.objects.create(institution=Institution.objects.create(name='Test University', type='university'), title='Admission form', price_ghs=100)
    def as_user(self, user): self.client.force_authenticate(user)
    def request_support(self, kind='career'):
        self.as_user(self.youth)
        return self.client.post('/api/conversations/', {'kind':kind, 'subject':'Please help', 'body':'I need human guidance.'}, format='json')
    def request_form(self):
        self.as_user(self.youth)
        return self.client.post('/api/form-sponsorships/', {'form':str(self.form.pk), 'supporting_information':'private academic history', 'contact_details':'private phone'}, format='json')
    def transition(self, ident, operation, **kwargs):
        return self.client.post(f'/api/form-sponsorships/{ident}/transition/', {'operation':operation, **kwargs}, format='json')
    def test_pending_request_and_private_history(self):
        r = self.request_support(); self.assertEqual(r.status_code,201)
        self.assertEqual(r.data['status'],'pending')
        ident=r.data['id']; self.assertTrue(Conversation.objects.get(pk=ident).messages.filter(automated=True).exists())
        self.as_user(self.other)
        self.assertEqual(self.client.get(f'/api/conversations/{ident}/messages/').status_code,404)
        self.assertEqual(self.client.post(f'/api/conversations/{ident}/read/',{}).status_code,404)
        self.assertEqual(self.client.get('/api/conversations/queue/').status_code,403)
    def test_real_presence_specialty_expiry_and_busy(self):
        self.as_user(self.unapproved)
        self.assertEqual(self.client.post('/api/conversations/presence/', {'available':True},format='json').status_code,403)
        ExpertPresence.objects.create(user=self.expert, specialty='career', available_until=timezone.now()+timedelta(minutes=1))
        r=self.request_support(); self.assertEqual(r.data['status'],'assigned'); self.assertEqual(str(r.data['expert']),str(self.expert.pk))
        # Even a fresh heartbeat cannot advertise an already assigned expert.
        self.as_user(self.expert); self.client.post('/api/conversations/presence/',{'available':True},format='json')
        self.assertEqual(self.client.get('/api/conversations/availability/').data['career'],0)
        self.assertEqual(self.request_support().data['status'],'pending')
        ExpertPresence.objects.filter(user=self.expert).update(specialty='pregnancy',available_until=timezone.now()-timedelta(seconds=1))
        self.assertEqual(self.request_support('pregnancy').data['status'],'pending')
    def test_queue_assign_reply_read_resolve(self):
        ExpertPresence.objects.create(user=self.expert, specialty='family_pressure')
        ident=self.request_support('family_pressure').data['id']
        self.as_user(self.expert)
        self.assertEqual(self.client.get('/api/conversations/queue/').data['count'],1)
        self.assertEqual(self.client.post(f'/api/conversations/{ident}/assign/',{}).status_code,200)
        r=self.client.post(f'/api/conversations/{ident}/messages/',{'body':'Let us discuss this together.'},format='json')
        self.assertEqual(r.status_code,201);self.assertFalse(r.data['automated']);self.assertEqual(r.data['author'],'Human expert')
        self.as_user(self.youth)
        self.assertGreater(self.client.get('/api/conversations/').data['results'][0]['unread'],0)
        self.client.post(f'/api/conversations/{ident}/read/',{})
        self.assertEqual(self.client.get('/api/conversations/').data['results'][0]['unread'],0)
        self.assertTrue(Notification.objects.filter(user=self.youth,title='New conversation message').exists())
        self.as_user(self.expert)
        self.assertEqual(self.client.post(f'/api/conversations/{ident}/resolve/',{}).status_code,200)
        self.assertEqual(self.client.post(f'/api/conversations/{ident}/messages/',{'body':'late'},format='json').status_code,400)
    def test_sponsorship_full_verification_and_privacy(self):
        r=self.request_form();self.assertEqual(r.status_code,201);ident=r.data['id']
        self.assertEqual(self.request_form().status_code,400)
        self.as_user(self.donor)
        public=self.client.get('/api/form-sponsorships/').data['results'][0]
        for key in ('applicant','supporting_information','contact_details','form_pin','purchase_evidence'):
            self.assertNotIn(key,public)
        self.assertEqual(self.transition(ident,'accept').status_code,200)
        self.as_user(self.donor2)
        self.assertIn(self.transition(ident,'accept').status_code,(400,404))
        self.as_user(self.donor)
        proof={'purchase_reference':'receipt123', 'purchase_evidence':'Receipt reference and purchase details', 'form_pin':'private-pin', 'serial_number':'private-serial'}
        self.assertEqual(self.transition(ident,'submit',**proof).data['status'],'awaiting_verification')
        self.assertEqual(self.transition(ident,'verify',next_steps='Apply now').status_code,403)
        self.as_user(self.youth)
        private=self.client.get(f'/api/form-sponsorships/{ident}/').data
        self.assertNotIn('form_pin',private);self.assertNotIn('purchase_evidence',private)
        self.as_user(self.admin)
        self.assertEqual(self.client.get(f'/api/form-sponsorships/{ident}/').data['form_pin'],'private-pin')
        r=self.transition(ident,'verify',next_steps='Our administrator will contact you privately.');self.assertEqual(r.status_code,200);self.assertEqual(r.data['status'],'fulfilled')
        self.assertEqual(self.transition(ident,'verify',next_steps='again').status_code,400)
        self.as_user(self.youth)
        msgs=self.client.get(f'/api/conversations/{r.data["conversation"]}/messages/').data['results']
        self.assertTrue(any('Administrator verified' in m['body'] for m in msgs))
        self.assertFalse(any('private-pin' in m['body'] for m in msgs))
        self.as_user(self.other);self.assertEqual(self.client.get(f'/api/form-sponsorships/{ident}/').status_code,404)
    def test_release_and_responsor(self):
        ident=self.request_form().data['id']; self.as_user(self.donor)
        self.transition(ident,'accept');self.assertEqual(self.transition(ident,'release').data['status'],'pending')
        self.as_user(self.donor2);self.assertEqual(self.transition(ident,'accept').data['status'],'accepted')
    def test_admin_only_activity_and_notifications(self):
        self.as_user(self.youth);self.assertEqual(self.client.get('/api/platform-activity/').status_code,403)
        self.as_user(self.admin);self.assertGreater(self.client.get('/api/platform-activity/').data['count'],0)
        self.assertTrue(Notification.objects.filter(user=self.admin).exists())
    def test_appointment_validation(self):
        self.as_user(self.youth)
        self.assertEqual(self.client.post('/api/conversations/',{'kind':'career','subject':'Visit','body':'Help','appointment':'2000-01-01T12:00:00Z'},format='json').status_code,400)
    def test_old_sponsorship_cannot_bypass_verification(self):
        self.as_user(self.donor)
        self.assertEqual(self.client.post('/api/sponsorships/',{},format='json').status_code,405)
    def test_story_youtube_validation(self):
        from stories.serializers import StorySerializer
        serializer=StorySerializer(data={'title':'Story','narrative':'Actual story','youtube_url':'https://example.com/fake'})
        self.assertFalse(serializer.is_valid());self.assertIn('youtube_url',serializer.errors)

    def test_quiz_scoring_storage_and_submission_retry(self):
        from accounts.models import YouthProfile
        from careers.quiz_scoring import question_banks, score_quiz
        import uuid
        YouthProfile.objects.create(user=self.youth, full_name='Applicant', education_level='shs')
        for track, questions in question_banks().items():
            answers={str(i):0 for i in range(len(questions))}
            profile=score_quiz(track, answers)
            self.assertEqual(profile['top_trait'], 'PRACTICAL' if track=='SHS_TERTIARY' else profile['top_trait'])
            self.as_user(self.youth)
            data={'track':track,'answers':answers,'submission_key':str(uuid.uuid4())}
            r=self.client.post('/api/quiz-responses/',data,format='json')
            self.assertEqual(r.status_code,201);self.assertEqual(r.data['profile'],profile)
            retry=self.client.post('/api/quiz-responses/',data,format='json')
            self.assertEqual(retry.status_code,200);self.assertEqual(retry.data['id'],r.data['id'])
        self.assertEqual(self.client.post('/api/quiz-responses/',{'track':'SHS_TERTIARY','answers':{'0':999}},format='json').status_code,400)
    def test_evidence_access_and_release_does_not_transfer_secrets(self):
        ident=self.request_form().data['id'];self.as_user(self.donor);self.transition(ident,'accept')
        self.transition(ident,'submit',purchase_reference='prior receipt',purchase_evidence='private receipt',form_pin='secret-pin',serial_number='secret-serial')
        self.as_user(self.admin);self.transition(ident,'return');self.transition(ident,'release')
        self.as_user(self.donor2);r=self.transition(ident,'accept')
        self.assertEqual(r.status_code,200);self.assertEqual(r.data['form_pin'],'')
        self.assertEqual(FormSponsorship.objects.get(pk=ident).evidence_history.count(),1)
        self.as_user(self.youth);self.assertEqual(self.client.get(f'/api/form-sponsorships/{ident}/evidence/').status_code,403)
    def test_conversation_list_query_count_is_bounded(self):
        for i in range(5): self.request_support()
        from django.test.utils import CaptureQueriesContext
        from django.db import connection
        with CaptureQueriesContext(connection) as queries:
            response=self.client.get('/api/conversations/')
        self.assertEqual(response.status_code,200)
        self.assertLessEqual(len(queries),3)

    def test_private_receipt_multipart_upload_and_download(self):
        from tempfile import TemporaryDirectory
        from unittest.mock import patch
        from django.core.files.storage import FileSystemStorage
        from django.core.files.uploadedfile import SimpleUploadedFile
        ident=self.request_form().data['id']; self.as_user(self.donor);self.transition(ident,'accept')
        fields={'operation':'submit','purchase_reference':'receipt','purchase_evidence':'Receipt details', 'form_pin':'pin', 'serial_number':'serial'}
        field=FormSponsorship._meta.get_field('purchase_file')
        with TemporaryDirectory() as directory, patch.object(field, 'storage', FileSystemStorage(location=directory)):
            fields['purchase_file']=SimpleUploadedFile('receipt.pdf', b'%PDF-1.7\n test receipt', content_type='application/pdf')
            response=self.client.post(f'/api/form-sponsorships/{ident}/transition/', fields, format='multipart')
            self.assertEqual(response.status_code,200); self.assertTrue(response.data['has_purchase_file'])
            self.assertNotIn('purchase_file',response.data)
            response=self.client.get(f'/api/form-sponsorships/{ident}/evidence/')
            self.assertEqual(response.status_code,200)
            self.assertTrue(b''.join(response.streaming_content).startswith(b'%PDF-'))
            response.close()
            self.as_user(self.youth)
            self.assertEqual(self.client.get(f'/api/form-sponsorships/{ident}/evidence/').status_code,403)
    def test_story_card_api_keeps_simple_shape_and_bounds_queries(self):
        from stories.models import Story
        from django.test.utils import CaptureQueriesContext
        from django.db import connection
        for i in range(4): Story.objects.create(title=f'Story {i}', narrative='Actual account', speaker_name='Speaker', consent_status='granted')
        with CaptureQueriesContext(connection) as queries:
            response=self.client.get('/api/stories/?view=cards')
        self.assertEqual(response.status_code,200);self.assertEqual(response.data['count'],4)
        self.assertIn('youtube_url',response.data['results'][0]);self.assertLessEqual(len(queries),2)

    def test_malformed_support_inputs_return_validation_errors(self):
        self.as_user(self.youth)
        self.assertEqual(self.client.post('/api/conversations/', {'kind':'career', 'subject':'Support', 'body':None}, format='json').status_code,400)
        self.assertEqual(self.client.post('/api/conversations/', {'kind':'career', 'subject':'Support', 'body':'Help', 'appointment':'2027-99-99T10:00:00Z'}, format='json').status_code,400)
        self.as_user(self.admin)
        self.assertEqual(self.client.post('/api/conversations/not-a-uuid/assign/', {}, format='json').status_code,400)
