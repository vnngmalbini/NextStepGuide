"""
Adds Forms Marketplace entries for Ghana's public Colleges of Education.

Source: EducateGhana, "49 Colleges of Education in Ghana, Complete List"
(read October 2026). Its table lists 49 rows, but two colleges appear twice
(Tumu, Savannah), so there are 47 distinct colleges.

All public Colleges of Education apply through one shared official portal
(https://admission.coeportal.edu.gh, checked live October 2026), so every
card links there. The article gives no application/voucher price, so
price_ghs is left null on purpose, same as GIMPA/UPSA/Ashesi in
seed_application_forms.py: the card shows the official link, never a
guessed fee. Re-verify the portal before each admissions cycle.

Existing Institution rows are reused wherever one already represents the
college (several have older/variant spellings, e.g. "Al-Faruq"). Rows are
only changed where the stored data is clearly wrong: a few names carry
scraping leftovers ("... (newly absorbed college") and three regions don't
match the college's town. Run with --dry-run first to see every change.

Run with: python manage.py seed_college_of_education_forms [--dry-run]
"""
from django.core.management.base import BaseCommand
from django.db import transaction

from accounts.models import Institution, normalize_institution_name
from marketplace.models import ApplicationForm

PORTAL_URL = 'https://admission.coeportal.edu.gh'
FORM_TITLE = 'Colleges of Education Application Form'
COE = Institution.Type.COLLEGE_OF_EDUCATION

# (display name, region, existing row name to reuse or None to create)
COLLEGES = [
    ('Accra College of Education', 'Greater Accra', 'Accra College of Education'),
    ('Peki College of Education', 'Volta', 'Peki College of Education'),
    ('Mount Mary College of Education', 'Eastern', 'Mount Mary College of Education'),
    ('Enchi College of Education', 'Western North', 'Enchi College of Education'),
    ('Evangelical Presbyterian College of Education', 'Volta', 'Evangelical Presbyterian College of Education'),
    ('Gbewaa College of Education', 'Upper East', 'Gbewaa College of Education'),
    ('Tumu College of Education', 'Upper West', 'Tumu College of Education'),
    ('McCoy College of Education', 'Upper West', None),
    ('Dambai College of Education', 'Oti', 'Dambai College of Education'),
    ('Gambaga College of Education', 'North East', 'Gambaga College of Education, Gambaga (newly absorbed college'),
    ('Foso College of Education', 'Central', 'Foso College of Education'),
    ('St. Francis College of Education', 'Volta', 'St. Francis College of Education'),
    ('OLA College of Education', 'Central', 'OLA College of Education'),
    ('Kibi Presbyterian College of Education', 'Eastern', 'Kibi Presbyterian College of Education'),
    ("St. Teresa's College of Education", 'Volta', "St. Teresa's College of Education"),
    ('Ada College of Education', 'Greater Accra', 'Ada College of Education'),
    ('Akatsi College of Education', 'Volta', 'Akatsi College of Education'),
    ('Agogo Presbyterian College of Education', 'Ashanti', 'Agogo Presbyterian College of Education'),
    ('Berekum College of Education', 'Bono', 'Berekum College of Education'),
    ('Akropong Presbyterian College of Education', 'Eastern', 'Akropong Presbyterian College of Education'),
    ("Presbyterian Women's College of Education", 'Eastern', "Presbyterian Women's College of Education"),
    ("St. John Bosco's College of Education", 'Upper East', "St. John Bosco's College of Education"),
    ('Christ the Teacher College of Education', 'Ashanti', 'Christ the Teacher College of Education'),
    ('Ghana Muslim Mission College of Education', 'Ashanti', None),
    ('St. Louis College of Education', 'Ashanti', 'St. Louis College of Education'),
    ('Wesley College of Education', 'Ashanti', 'Wesley College of Education'),
    ('Mampong Technical College of Education', 'Ashanti', 'Mampong Technical College of Education'),
    ('Akrokerri College of Education', 'Ashanti', 'Akrokerri College of Education'),
    ('Offinso College of Education', 'Ashanti', 'Offinso College of Education'),
    ('Agona SDA College of Education', 'Ashanti', 'Agona SDA College of Education'),
    ('Abetifi Presbyterian College of Education', 'Eastern', 'Abetifi Presbyterian College of Education'),
    ('Methodist College of Education', 'Eastern', 'Methodist College of Education (Ghana)'),
    ('Al-Faruq College of Education', 'Bono', 'Al-Faruq College of Education'),
    ('Atebubu College of Education', 'Bono East', 'Atebubu College of Education'),
    ('Bagabaga College of Education', 'Northern', 'Bagabaga College of Education'),
    ('Tamale College of Education', 'Northern', 'Tamale College of Education'),
    ('St. Vincent College of Education', 'Northern', 'St. Vincent College of Education'),
    ('Evangelical Presbyterian College of Education, Bimbilla', 'Northern', None),
    ('Savannah College of Education', 'Savannah', None),
    ('Bia Lamplighter College of Education', 'Western North',
     'Bia Lamplighter College of Education, Sefwi-Debiso (newly absorbed college'),
    ('Wiawso College of Education', 'Western North', 'Wiawso College of Education'),
    ('Holy Child College of Education', 'Western', 'Holy Child College of Education'),
    ('Komenda College of Education', 'Central', 'Komenda College of Education'),
    ('St. Ambrose College of Education', 'Bono',
     'St. Ambrose College of Education, Dormaa Akwamu, Dormaa Municipal District (newly absorbed college'),
    # Bechem is in today's Ahafo Region; the article's "Bono" predates the 2019 split.
    ("St. Joseph's College of Education", 'Ahafo', 'St. Joseph’s College of Education'),
    ('Nusrat Jahan Ahmadiyya College of Education', 'Upper West', 'Nusrat Jahan Ahmadiyya College of Education'),
    ('SDA College of Education, Asokore', 'Eastern', None),
]


class Command(BaseCommand):
    help = "Adds Forms Marketplace entries for Ghana's 47 public Colleges of Education."

    def add_arguments(self, parser):
        parser.add_argument('--dry-run', action='store_true', help='Show what would change without saving.')

    def handle(self, *args, dry_run=False, **options):
        assert len(COLLEGES) == 47 and len({name for name, _, _ in COLLEGES}) == 47

        created_institutions, updated_institutions, created_forms, skipped_forms = [], [], 0, 0

        with transaction.atomic():
            for display_name, region, existing_name in COLLEGES:
                if existing_name:
                    # After a first run the messy name has already been
                    # cleaned, so look for either spelling.
                    institution = (
                        Institution.objects.filter(name=existing_name, type=COE).first()
                        or Institution.objects.filter(
                            normalized_name=normalize_institution_name(existing_name),
                            type=COE,
                        ).first()
                        or Institution.objects.get(
                            normalized_name=normalize_institution_name(display_name),
                            type=COE,
                        )
                    )
                    changes = []
                    # Clean the stored name only where it differs (scraping
                    # leftovers); a curly vs straight apostrophe isn't worth an edit.
                    if institution.name.replace('’', "'") != display_name:
                        changes.append(f'name "{institution.name}" -> "{display_name}"')
                        institution.name = display_name
                    if institution.region != region:
                        changes.append(f'region {institution.region} -> {region}')
                        institution.region = region
                    if not institution.application_url:
                        changes.append('application link added')
                        institution.application_url = PORTAL_URL
                    if changes:
                        updated_institutions.append(f'{display_name}: ' + '; '.join(changes))
                        institution.save()
                else:
                    institution, was_created = Institution.objects.get_or_create_by_name(
                        display_name,
                        defaults={'type': COE, 'region': region, 'application_url': PORTAL_URL},
                    )
                    if was_created:
                        created_institutions.append(f'{display_name} ({region})')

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
        self.stdout.write(f'{prefix}Updated institutions ({len(updated_institutions)}):')
        for line in updated_institutions:
            self.stdout.write(f'  ~ {line}')
        self.stdout.write(f'{prefix}Application forms created: {created_forms} (already present: {skipped_forms})')
