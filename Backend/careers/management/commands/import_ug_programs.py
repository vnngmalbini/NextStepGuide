"""Import all 63 listings from the supplied UG cut-off PDF, without guessing requirements."""
import json
import re
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand
from django.db import transaction

from accounts.models import Institution
from careers.models import CareerPath, Course


def normalized(title):
    return re.sub(r'[^a-z0-9]', '', title.lower())


def program_title(row):
    suffix = row['faculty'] if row['faculty'] in ('Distance Education', 'Accra City Campus') else ''
    # The education BA is a separate listing from humanities BA bouquets.
    if row['title'] == 'Bachelor of Arts' and row['faculty'] == 'College of Education':
        suffix = 'College of Education'
    return row['title'] + (f' ({suffix})' if suffix else '')


class Command(BaseCommand):
    help = 'Import University of Ghana undergraduate programs from the supplied cut-off PDF.'

    @transaction.atomic
    def handle(self, *args, **options):
        rows = json.loads((Path(settings.BASE_DIR) / 'data/ug_undergraduate_cutoffs.json').read_text(encoding='utf-8'))
        assert len(rows) == 63
        institution = Institution.objects.get(name__iexact='University of Ghana')
        existing = {normalized(c.title): c for c in institution.courses.all()}
        aliases = {
            'Bachelor of Medicine and Bachelor of Surgery': 'MB ChB Medicine and Surgery',
            'Bachelor of Laws': 'Bachelor of Laws (LLB)',
        }
        created = updated = 0
        for row in rows:
            title = program_title(row)
            course = existing.get(normalized(title)) or existing.get(normalized(aliases.get(title, '')))
            notes = [
                'Source: supplied University of Ghana Undergraduate Programmes and Cut-Off Points PDF, compiled from https://admissions.ug.edu.gh/undergraduate/cut-off.',
                'Academic year is not specified. Confirm current requirements with UG admissions. Cut-offs do not guarantee admission.',
            ]
            for key, label in [('first_choice', 'First choice'), ('fee_paying', 'Fee paying'), ('second_choice', 'Second choice')]:
                if row[key]:
                    notes.append(f'{label} cut-off aggregate: {row[key]}.')
            if '(' in row['first_choice']:
                notes.append('Parentheses and M notation are reproduced as published; the source does not explain all notation. Confirm with admissions.')
            if 'Family & Child Studies' in title:
                notes.append('The source states that affirmative action for Family and Child Studies is given to males.')
            defaults = dict(
                title=title, faculty=row['faculty'], level=Course.Level.BACHELORS,
                cutoff_point=row['first_choice'], cutoff_point_year='Academic year not specified',
                cutoff_source_name='Supplied UG undergraduate cut-off PDF (academic year not stated)',
                cutoff_source_url='https://admissions.ug.edu.gh/undergraduate/cut-off',
                cutoff_source_kind='document',
                core_requirements='',
                cutoff_point_system='Published UG cut-off aggregate; lower is more competitive. Parentheses and M are retained as published; confirm notation with admissions.',
                elective_requirements=row['subjects'],
                entry_requirements=row['subjects'] or 'Confirm full entry requirements with UG admissions.',
                additional_requirements=' '.join(notes),
            )
            if course:
                for key, value in defaults.items():
                    setattr(course, key, value)
                course.save()
                updated += 1
            else:
                text = title.lower()
                if 'Health' in row['faculty'] or 'Education' in row['faculty'] or 'laws' in text or 'social work' in text or 'psychology' in text:
                    trait = CareerPath.Trait.PEOPLE
                elif any(s in text for s in ('computer', 'information technology', 'actuarial', 'mathematical')):
                    trait = CareerPath.Trait.TECH
                elif any(s in text for s in ('administration', 'business')):
                    trait = CareerPath.Trait.BUSINESS
                elif any(s in text for s in ('fine arts', 'music', 'bachelor of arts')):
                    trait = CareerPath.Trait.CREATIVE
                else:
                    trait = CareerPath.Trait.PRACTICAL
                path = CareerPath.objects.filter(trait=trait).first()
                if not path:
                    path = CareerPath.objects.create(trait=trait, title=dict(CareerPath.Trait.choices)[trait])
                course = Course.objects.create(institution=institution, career_path=path, **defaults)
                created += 1
            course.career_path.institutions.add(institution)
        for row in rows:
            course = institution.courses.get(title=program_title(row))
            assert course.cutoff_point == row['first_choice']
            assert course.elective_requirements == row['subjects']
        self.stdout.write(self.style.SUCCESS(f'Imported and verified all 63 PDF listings: {created} created, {updated} updated. University of Ghana now has {institution.courses.count()} programs.'))
