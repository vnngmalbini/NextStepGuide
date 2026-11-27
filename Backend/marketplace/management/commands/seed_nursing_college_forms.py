"""
Adds Forms Marketplace entries for reputable Nursing and Midwifery Training
Colleges in Ghana.

Source: Wikipedia, "List of Nursing Training Colleges in Ghana" (read
October 2026). That list is unreliable as-is, it has duplicates
(Pantang twice, Winneba twice), non-nursing entries ("My Play Room
School"), garbled rows ("Jomkionr") and wrong regions (Navrongo listed under
Northern, Fomena under Central, "Sekondi" as a region). Only these were
kept, with regions corrected to today's 16 regions:
  - public Ministry of Health / GHS nursing, midwifery and community
    health nursing colleges, and
  - long-established mission (CHAG) colleges.
Small private schools from the list were left out on purpose.

Public colleges apply through a shared Ministry of Health portal, but its
address couldn't be confirmed live in October 2026, so application_url is
left blank (cards then show only Sponsorship, never a guessed link) and
price_ghs is null. Add the verified portal URL once confirmed.

Existing Institution rows are reused where one already represents the
college (Korle Bu, KATH, 37 Military, Tamale, Bolgatanga).

Run with: python manage.py seed_nursing_college_forms [--dry-run]
"""
from django.core.management.base import BaseCommand
from django.db import transaction

from accounts.models import Institution
from marketplace.models import ApplicationForm

FORM_TITLE = 'Nursing & Midwifery Application Form'
NTC = Institution.Type.NURSING_TRAINING_COLLEGE

# (display name, region), rows already in the database are matched by name.
COLLEGES = [
    # Already seeded
    ('Korle Bu Nursing and Midwifery Training College', 'Greater Accra'),
    ('37 Military Hospital School of Nursing', 'Greater Accra'),
    ('Komfo Anokye Nursing and Midwifery Training College', 'Ashanti'),
    ('Nurses and Midwifery Training College, Tamale', 'Northern'),
    ('Nurses and Midwifery Training College, Bolgatanga', 'Upper East'),
    # Public (Ministry of Health / GHS)
    ('Nursing and Midwifery Training College, Teshie', 'Greater Accra'),
    ('Nursing and Midwifery Training College, Pantang', 'Greater Accra'),
    ('Kumasi Nursing and Midwifery Training College', 'Ashanti'),
    ('Mampong Nursing and Midwifery Training College', 'Ashanti'),
    ('Ankaful Nursing and Midwifery Training College', 'Central'),
    ('Cape Coast Nursing and Midwifery Training College', 'Central'),
    ('Bawku Nursing and Midwifery Training College', 'Upper East'),
    ('Navrongo Nursing and Midwifery Training College', 'Upper East'),
    ('Ho Nursing and Midwifery Training College', 'Volta'),
    ('Hohoe Midwifery Training College', 'Volta'),
    ('Koforidua Nursing and Midwifery Training College', 'Eastern'),
    ('Sekondi Nursing and Midwifery Training College', 'Western'),
    ('Sunyani Nursing and Midwifery Training College', 'Bono'),
    ('Berekum Nursing and Midwifery Training College', 'Bono'),
    ('Nursing and Midwifery Training College, Seikwa', 'Bono'),
    ('College of Health and Well-Being, Kintampo', 'Bono East'),
    ("Community Health Nurses' Training College, Winneba", 'Central'),
    ("Community Health Nurses' Training College, Esiama", 'Western'),
    ("Community Health Nurses' Training College, Navrongo", 'Upper East'),
    ("Community Health Nurses' Training College, Fomena", 'Ashanti'),
    # Mission (CHAG)
    ('Jirapa Nursing and Midwifery Training College', 'Upper West'),
    ('Holy Family Nursing and Midwifery Training College, Nkawkaw', 'Eastern'),
    ('Presbyterian Nursing and Midwifery Training College, Agogo', 'Ashanti'),
    ('Presbyterian Nursing and Midwifery Training College, Dormaa Ahenkro', 'Bono'),
    ('Seventh-day Adventist Nursing and Midwifery Training College, Kwadaso', 'Ashanti'),
    ("St. Patrick's Nursing and Midwifery Training College, Offinso", 'Ashanti'),
]


class Command(BaseCommand):
    help = 'Adds Forms Marketplace entries for reputable Nursing and Midwifery Training Colleges in Ghana.'

    def add_arguments(self, parser):
        parser.add_argument('--dry-run', action='store_true', help='Show what would change without saving.')

    def handle(self, *args, dry_run=False, **options):
        assert len({name for name, _ in COLLEGES}) == len(COLLEGES)

        created_institutions, created_forms, skipped_forms = [], 0, 0

        with transaction.atomic():
            for name, region in COLLEGES:
                institution, was_created = Institution.objects.get_or_create_by_name(
                    name, defaults={'type': NTC, 'region': region}
                )
                if was_created:
                    created_institutions.append(f'{name} ({region})')

                _, form_created = ApplicationForm.objects.get_or_create(
                    institution=institution, title=FORM_TITLE, defaults={'price_ghs': None}
                )
                if form_created:
                    created_forms += 1
                else:
                    skipped_forms += 1

            if dry_run:
                transaction.set_rollback(True)

        prefix = '[DRY RUN, nothing saved] ' if dry_run else ''
        self.stdout.write(f'{prefix}New institutions ({len(created_institutions)}):')
        for line in created_institutions:
            self.stdout.write(f'  + {line}')
        self.stdout.write(f'{prefix}Application forms created: {created_forms} (already present: {skipped_forms})')
