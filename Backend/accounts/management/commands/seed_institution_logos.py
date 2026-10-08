"""
Attaches each institution's official logo to the matching (already-seeded)
Institution row. The image files live in Frontend/public/institution-logos/.

Run with: python manage.py seed_institution_logos

Logos were taken from the institution's Wikipedia infobox (Wikimedia) or,
for Kumasi Technical University and University for Development Studies,
from the institution's own site (kstu.edu.gh; the 256px image inside
https://www.uds.edu.gh/favicon.ico, saved as PNG), and
each was checked by eye against the institution name (September 2026).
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
}


class Command(BaseCommand):
    help = "Sets Institution.logo_url for institutions with a verified logo file."

    def handle(self, *args, **options):
        updated = 0
        missing = []
        for name, logo_url in INSTITUTION_LOGOS.items():
            count = Institution.objects.filter(name=name).update(logo_url=logo_url)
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
