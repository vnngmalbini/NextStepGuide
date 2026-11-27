"""Import the supplied Academic City directory without conflating eligibility and selection cut-offs."""
import json
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand
from django.db import transaction

from accounts.models import Institution
from careers.models import CareerPath, Course
from careers.management.commands.import_ug_programs import normalized


def entry_requirements(row):
    text = f'Ghana applicants: WASSCE - {row["wassce"]}; SSSCE - {row["sssce"]}. '
    if row['aggregate_stated']:
        text += 'These are eligibility aggregates, not a separate competitive selection cut-off. '
    else:
        text += 'The supplied program entry specifies subject-grade thresholds; no separate aggregate is stated. Six subjects comprise three core subjects and three relevant electives. '
    if row['title'].startswith('BBA'):
        text += 'Business core subjects: English Language, Mathematics, and Integrated Science, plus three relevant electives. '
    elif row['title'].startswith('BA '):
        text += 'Communication Arts core subjects: English Language, Core Mathematics, and Social Studies or Integrated Science, plus three relevant electives. '
    if row['title'] == 'BSc in Artificial Intelligence':
        text += 'Relevant electives include Elective Mathematics, Physics, and another relevant elective. '
    elif row['title'] == 'BSc in Electric Vehicle Engineering':
        text += 'The directory identifies Chemistry or an approved equivalent among the program-specific requirements. '
    elif row['title'] in ('BSc in Robotics Engineering', 'BSc in Unmanned Aerial Systems (UAS) Engineering'):
        text += 'The directory identifies Chemistry or another relevant elective among the program-specific requirements. '
    return text + 'Consult the linked official program page for the full core/elective subject combination and current admission conditions.'


def trait_for(row):
    if row['title'].startswith('BBA'):
        return CareerPath.Trait.BUSINESS
    if row['title'].startswith('BA '):
        return CareerPath.Trait.CREATIVE
    if 'Computational' in row['faculty'] or 'Computer Engineering' in row['title']:
        return CareerPath.Trait.TECH
    if 'Biomedical' in row['title']:
        return CareerPath.Trait.PEOPLE
    return CareerPath.Trait.PRACTICAL


class Command(BaseCommand):
    help = 'Import all 22 undergraduate programs from the supplied Academic City PDF.'

    @transaction.atomic
    def handle(self, *args, **options):
        rows = json.loads((Path(settings.BASE_DIR) / 'data/academic_city_undergraduate_programmes.json').read_text(encoding='utf-8'))
        if len(rows) != 22 or len({r['title'] for r in rows}) != 22:
            raise ValueError('Expected all 22 unique Academic City programs.')
        institution = Institution.objects.get(name__iexact='Academic City University')
        existing = {normalized(c.title.replace(' in ', ' ')): c for c in institution.courses.all()}
        paths = {p.trait: p for p in CareerPath.objects.all()}
        for trait, label in CareerPath.Trait.choices:
            if trait not in paths:
                paths[trait] = CareerPath.objects.create(trait=trait, title=label)
        added, updated = [], []
        fields = ['title', 'faculty', 'department', 'level', 'duration', 'core_requirements', 'elective_requirements', 'entry_requirements', 'additional_requirements', 'cutoff_point', 'cutoff_point_year', 'cutoff_point_system', 'cutoff_source_name', 'cutoff_source_url', 'cutoff_source_kind']
        for row in rows:
            values = dict(
                title=row['title'], faculty=row['faculty'], department=row['department'], level=Course.Level.BACHELORS,
                duration='', core_requirements='', elective_requirements='', entry_requirements=entry_requirements(row),
                cutoff_point='', cutoff_point_year='', cutoff_point_system='',
                cutoff_source_name='Supplied Academic City undergraduate directory (document dated 15 November 2026)',
                cutoff_source_url=row['source_url'], cutoff_source_kind='document',
                additional_requirements=(
                    'Program names and faculty/department groupings correspond to Academic City’s official undergraduate directory: https://acity.edu.gh/undergraduate-programmes/. '
                    'Entry thresholds were transcribed from the supplied PDF; its checked date is a document date, not a separately established verification date. '
                    'No academic admission cycle is specified in the PDF. Eligibility does not guarantee admission. '
                    'Check the linked official program page and https://acity.edu.gh/entry-requirements/ before applying.'
                ),
            )
            course = existing.get(normalized(row['title'].replace(' in ', ' ')))
            if course:
                for field, value in values.items():
                    setattr(course, field, value)
                updated.append(course)
            else:
                added.append(Course(institution=institution, career_path=paths[trait_for(row)], **values))
        Course.objects.bulk_create(added)
        if updated:
            Course.objects.bulk_update(updated, fields)
        for trait in {trait_for(row) for row in rows}:
            paths[trait].institutions.add(institution)
        saved = {course.title: course for course in institution.courses.all()}
        for row in rows:
            course = saved[row['title']]
            if course.cutoff_point or course.entry_requirements != entry_requirements(row) or course.cutoff_source_url != row['source_url']:
                raise ValueError(f'Import verification failed: {row["title"]}')
        self.stdout.write(self.style.SUCCESS(f'Imported and checked all 22 programs: {len(added)} created, {len(updated)} updated. Academic City University now has {len(saved)} programs. Page: /institutions/{institution.id}'))
