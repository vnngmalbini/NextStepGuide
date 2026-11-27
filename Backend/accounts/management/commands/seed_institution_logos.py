"""
Attaches each institution's official logo to the matching (already-seeded)
Institution row. The image files live in Frontend/public/institution-logos/.

Run with: python manage.py seed_institution_logos

Logos were taken from the institution's Wikipedia infobox (Wikimedia) or,
for Kumasi Technical University and University for Development Studies,
from the institution's own site (kstu.edu.gh; the 256px image inside
https://www.uds.edu.gh/favicon.ico, saved as PNG), and
each was checked by eye against the institution name (September 2026).

Colleges of Education and nursing colleges (October 2026) have no logos on
Wikimedia, so theirs come from each college's own website, found via its
Wikipedia infobox or its ROR registry entry (ror.org). Each was checked by
eye: the crest names the college or matches its site header. Files were
trimmed, sized to at most 256px and saved as PNG; the source URL is noted
next to each entry. Colleges whose site was down or showed no logo are left
out, and the marketplace shows an initials badge for them instead.

The additional nursing and education logos supplied in Institution_Logos.pdf
(November 2026) are extracted to Frontend/public/institution-logos/supplied-pdf/.
Only entries marked with a confirmed logo are included; spelling variants
point to the same image so the command updates existing rows without creating
institutions.
"""
from django.core.management.base import BaseCommand

from accounts.models import Institution

# name must match the Institution.name value exactly as seeded by
# seed_universities.py / seed_ghana_data.py.
INSTITUTION_LOGOS = {
    'University of Ghana': '/institution-logos/ug.png',
    'Kwame Nkrumah University of Science and Technology': '/institution-logos/knust.jpg',
    'University of Cape Coast': '/institution-logos/ucc.webp',
    'University of Education, Winneba': '/institution-logos/uew.jpg',
    'Ghana Institute of Management and Public Administration': '/institution-logos/gimpa.jpg',
    'University for Development Studies': '/institution-logos/uds.png',
    'University of Professional Studies':'/institution-logos/upsa.png',
    'University of Professional Studies, Accra': '/institution-logos/upsa.png',
    'University of Mines and Technology': '/institution-logos/umat.jpg',
    'Ashesi University': '/institution-logos/ashesi.png',
    'Accra Technical University': '/institution-logos/atu.png',
    'Kumasi Technical University': '/institution-logos/kstu.png',
    # Colleges of Education
    'Abetifi Presbyterian College of Education': '/institution-logos/abetifi-presbyterian-college-of-education.png',  # abeticoe.edu.gh
    'Accra College of Education': '/institution-logos/accra-college-of-education.png',  # supplied by the NextStepGuide team
    'Ada College of Education': '/institution-logos/ada-college-of-education.png',  # adacoe.edu.gh
    'Akatsi College of Education': '/institution-logos/akatsi-college-of-education.png',  # akatsico.edu.gh
    'Akropong Presbyterian College of Education': '/institution-logos/akropong-presbyterian-college-of-education.png',  # pce.edu.gh
    'Al-Faruq College of Education': '/institution-logos/al-faruq-college-of-education.png',  # afcoe.edu.gh
    'Atebubu College of Education': '/institution-logos/atebubu-college-of-education.png',  # atecoe.edu.gh
    'Bagabaga College of Education': '/institution-logos/bagabaga-college-of-education.png',  # bace.edu.gh
    'Berekum College of Education': '/institution-logos/berekum-college-of-education.png',  # becoled.edu.gh
    'Bia Lamplighter College of Education': '/institution-logos/bia-lamplighter-college-of-education.png',  # blce.edu.gh
    'Enchi College of Education': '/institution-logos/enchi-college-of-education.png',  # supplied by the NextStepGuide team
    'Dambai College of Education': '/institution-logos/dambai-college-of-education.png',  # dace.edu.gh site icon (2021-25), via Wayback Machine; site now down
    'Evangelical Presbyterian College of Education':'/institution-logos/evangelical-presbyterian-college-of-education-amedzofe.png',  # Amedzofe; supplied by the NextStepGuide team
    'Evangelical Presbyterian College of Education, Bimbilla': '/institution-logos/evangelical-presbyterian-college-of-education-bimbilla.png',  # epcoebimbilla.edu.gh
    'Gambaga College of Education': '/institution-logos/gambaga-college-of-education.png',  # gacoe.edu.gh
    'Kibi Presbyterian College of Education': '/institution-logos/kibi-presbyterian-college-of-education.png',  # kpce.edu.gh
    'Komenda College of Education': '/institution-logos/komenda-college-of-education.png',  # komendacollege.edu.gh
    'Mampong Technical College of Education': '/institution-logos/mampong-technical-college-of-education.png',  # mtce.edu.gh
    'McCoy College of Education': '/institution-logos/mccoy-college-of-education.png',  # mccoy.edu.gh
    'Mount Mary College of Education': '/institution-logos/mount-mary-college-of-education.png',  # supplied by the NextStepGuide team
    'OLA College of Education': '/institution-logos/ola-college-of-education.png',  # olacoe.edu.gh
    'Offinso College of Education': '/institution-logos/offinso-college-of-education.png',  # ofce.edu.gh
    'Peki College of Education': '/institution-logos/peki-college-of-education.png',  # supplied by the NextStepGuide team
    "Presbyterian Women's College of Education": '/institution-logos/presbyterian-womens-college-of-education.png',  # pwce.edu.gh
    'SDA College of Education, Asokore': '/institution-logos/sda-college-of-education-asokore.png',  # sedacoe.edu.gh
    'St. Ambrose College of Education': '/institution-logos/st-ambrose-college-of-education.png',  # sace.edu.gh
    'St. Francis College of Education': '/institution-logos/st-francis-college-of-education.png',  # franco.edu.gh
    "St. John Bosco's College of Education": '/institution-logos/st-john-boscos-college-of-education.png',  # bosco.edu.gh
    'St. Joseph’s College of Education': '/institution-logos/st-josephs-college-of-education.png',  # joscobechem.edu.gh (curly apostrophe, as stored)
    'St. Louis College of Education': '/institution-logos/st-louis-college-of-education.png',  # slce.edu.gh
    'Tamale College of Education': '/institution-logos/tamale-college-of-education.png',  # tace.edu.gh
    'Tumu College of Education': '/institution-logos/tumu-college-of-education.png',  # tuce.edu.gh
    'Wesley College of Education': '/institution-logos/wesley-college-of-education.png',  # wesco.edu.gh
    # Nursing / health training colleges
    'College of Health and Well-Being, Kintampo': '/institution-logos/college-of-health-and-well-being-kintampo.png',  # cohk.edu.gh
    'Ho Nursing and Midwifery Training College': '/institution-logos/ho-nursing-and-midwifery-training-college.png',  # ntcho.edu.gh
    # Confirmed logos from the supplied Institution_Logos.pdf
    'Jirapa Nurses Training College': '/institution-logos/supplied-pdf/jirapa-nurses-training-college.png',
    'Komfo Anokye Nursing and Midwifery Training College': '/institution-logos/supplied-pdf/komfo-anokye-nmtc-kumasi.png',
    "Community Health Nurses' Training College, Navrongo": '/institution-logos/supplied-pdf/community-health-nursing-college-navrongo.png',
    'Bolgatanga Midwifery Training College': '/institution-logos/supplied-pdf/bolgatanga-midwifery-training-college.png',
    'Berekum Nursing and Midwifery Training College': '/institution-logos/supplied-pdf/holy-family-nmtc-berekum.png',
    'Holy Family Nursing and Midwifery Training College, Techiman': '/institution-logos/supplied-pdf/holy-family-nmtc-techiman.png',
    'Holy Family Nursing and Midwifery Training College, Nkawkaw': '/institution-logos/supplied-pdf/holy-family-catholic-nmtc-nkawkaw.png',
    'Agogo Presbyterian College of Education': '/institution-logos/supplied-pdf/agogo-presbyterian-womens-college-of-education.png',
    'Agona SDA College of Education': '/institution-logos/supplied-pdf/agona-sda-college-of-education.png',
    'Akrokerri College of Education': '/institution-logos/supplied-pdf/akrokerri-college-of-education.png',
    'Christ the Teacher College of Education': '/institution-logos/supplied-pdf/christ-the-teacher-college-of-education.png',
    'Foso College of Education': '/institution-logos/supplied-pdf/foso-college-of-education.png',
    'Ghana Muslim Mission College of Education': '/institution-logos/supplied-pdf/ghana-muslim-mission-college-of-education.png',
    'Holy Child College of Education': '/institution-logos/supplied-pdf/holy-child-college-of-education.png',
    'Jasikan College of Education': '/institution-logos/supplied-pdf/jasikan-college-of-education.png',
}

INSTITUTION_LOGO_ALIASES = {
    'Jirapa Nurses Training College': ['Community Health Nursing Training College, Jirapa'],
    'Komfo Anokye Nursing and Midwifery Training College': [
        'Kumasi Nursing and Midwifery Training College',
        "Kumasi Nurses' Training College",
        'Nursing and Midwifery Training College, Kumasi',
        'KATH Nursing & Midwifery Training College',
    ],
    "Community Health Nurses' Training College, Navrongo": [
        'Community Health Nursing Training College, Navrongo',
        'Navorongo community Heath Nurses Training College',
    ],
    'Berekum Nursing and Midwifery Training College': [
        'Holy Family Nursing and Midwifery Training College, Berekum',
    ],
    'Holy Family Nursing and Midwifery Training College, Nkawkaw': [
        'Nkawkaw Nurses Training College',
        'Holy Family Nursing Midwifery Training School',
    ],
    'Agogo Presbyterian College of Education': [
        'Agogo Presbyterian Women’s College of Education',
    ],
    'Agona SDA College of Education': [
        'Seventh Day Adventist (SDA) College of Education',
        'Seventh-day Adventist College of Education, Agona-Ashanti',
    ],
}


class Command(BaseCommand):
    help = "Sets Institution.logo_url for institutions with a verified logo file."

    def handle(self, *args, **options):
        updated = 0
        missing = []
        for name, logo_url in INSTITUTION_LOGOS.items():
            # Accept either apostrophe style, since seed data mixes ' and ’.
            names = {name, *INSTITUTION_LOGO_ALIASES.get(name, [])}
            spellings = {
                spelling
                for institution_name in names
                for spelling in (
                    institution_name,
                    institution_name.replace('’', "'"),
                    institution_name.replace("'", '’'),
                )
            }
            count = Institution.objects.filter(name__in=spellings).update(logo_url=logo_url)
            if count:
                updated += count
            else:
                missing.append(name)

        self.stdout.write(f'Institutions updated with logo_url: {updated}')
        if missing:
            self.stdout.write(
                self.style.WARNING(
                    'No matching Institution row found for: ' + ', '.join(missing)
                )
            )
