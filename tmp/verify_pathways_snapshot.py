import json
from collections import Counter
from pathlib import Path
import os

from django.core.management import call_command
from django.db.models import Count
from django.conf import settings
from rest_framework.test import APIClient

from accounts.application_fees import public_application_fees
from accounts.models import AdmissionApplicationFee, Institution
from careers.models import Career, CareerPath, Course, ProgrammeCareerPathway
from marketplace.models import ApplicationForm

source = json.loads(Path('../tmp/pathways-live-inventory.json').read_text(encoding='utf-8'))
if os.environ.get('PATHWAYS_PREVIEW_DATABASE'):
    settings.DATABASES['default']['NAME'] = os.environ['PATHWAYS_PREVIEW_DATABASE']
call_command('migrate', verbosity=0)
Institution.objects.bulk_create([Institution(**row) for row in source['institutions']])
field = CareerPath.objects.create(title='Engineering, Construction & Agriculture')
CareerPath.objects.create(title='Healthcare, Education & Social Services')
Career.objects.bulk_create([Career(career_path=field, **row) for row in source['careers']])
Course.objects.bulk_create([Course(career_path=field, **row) for row in source['courses']])
AdmissionApplicationFee.objects.bulk_create([AdmissionApplicationFee(**row) for row in source['fees']])
ApplicationForm.objects.bulk_create([ApplicationForm(**row) for row in source['forms']])

report_path = Path('../artifacts/tertiary-pathways-evidence-review.json')
call_command('import_programme_career_evidence', apply=True)
call_command('import_programme_career_evidence', apply=True, report=report_path)
report = json.loads(report_path.read_text(encoding='utf-8'))
assert report['new_links'] == 0
assert not ProgrammeCareerPathway.objects.values('course_id', 'career_id').annotate(n=Count('id')).filter(n__gt=1).exists()
client = APIClient()
links = ProgrammeCareerPathway.objects.select_related('course', 'career')
for career_id in set(links.values_list('career_id', flat=True)):
    response = client.get(f'/api/careers/{career_id}/')
    assert response.status_code == 200
    assert {course['id'] for course in response.data['courses']} == {
        str(pathway.course_id) for pathway in links if pathway.career_id == career_id
    }
for course_id in set(links.values_list('course_id', flat=True)):
    response = client.get(f'/api/courses/{course_id}/')
    assert response.status_code == 200
    assert {career['id'] for career in response.data['careers']} == {
        str(pathway.career_id) for pathway in links if pathway.course_id == course_id
    }
    assert all(career['source_url'] and (not career['requirement'] or career['requirement_url']) for career in response.data['careers'])

published_fees = set()
no_public_fee = []
for institution in Institution.objects.prefetch_related('application_fees'):
    visible = public_application_fees(institution)
    response = client.get(f'/api/institutions/{institution.pk}/')
    assert response.status_code == 200
    assert len(response.data['application_fees']) == len(visible)
    published_fees.update(fee.pk for fee in visible)
    if not visible:
        no_public_fee.append({'institution': institution.name, 'id': str(institution.pk), 'type': institution.type})
marketplace = client.get('/api/application-forms/')
assert marketplace.status_code == 200 and all(form['price_ghs'] is None for form in marketplace.data)
fee_count = Counter()
fee_pending = []
for fee in AdmissionApplicationFee.objects.select_related('institution'):
    if fee.pk in published_fees:
        continue
    fee_count[fee.status] += 1
    fee_pending.append({'institution': fee.institution.name, 'intake': fee.intake, 'applicant_category': fee.applicant_category,
                        'source_url': fee.source_url, 'saved_status': fee.status})
report.update({
    'applied_to': 'local SQLite copy of the public catalogue inventory',
    'new_links_in_snapshot': links.count(),
    'snapshot_public_link_checks': links.count(),
    'snapshot_career_targets_checked': len(set(links.values_list('career_id', flat=True))),
    'snapshot_duplicate_links': 0,
    'institution_directory_records_in_snapshot': Institution.objects.count(),
    'institution_fee_rows_published': len(published_fees),
    'institution_fee_rows_withheld_by_saved_status': fee_count,
    'institution_fee_rows_withheld': fee_pending,
    'institutions_without_a_publishable_fee': sorted(no_public_fee, key=lambda item: item['institution']),
    'marketplace_legacy_prices_suppressed': ApplicationForm.objects.filter(price_ghs__isnull=False).count(),
})
report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print({key: value for key, value in report.items() if not isinstance(value, list)})
