"""Import the supplied Bolgatanga directory, preserving entry routes and unknown requirements."""
import json
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand
from django.db import transaction

from accounts.models import Institution
from careers.models import CareerPath, Course
from careers.management.commands.import_ug_programs import normalized


def requirements_for(row):
    if row['pathway'] == 'masters':
        return (
            'Bachelor’s degree in a related field from a recognised university or institution, with at least Second Class Lower honours. '
            'Pass a selection interview. Provide two signed and sealed referee reports, an original transcript, and a certified copy of the bachelor’s degree. '
            'Referee reports are submitted to the Registrar, Bolgatanga Technical University, P. O. Box 767, Bolgatanga. '
            'Submit a proposal of no more than 1,500 words in the area of interest, both online and in hard copy. Confirm current submission instructions with the university.'
        )
    return 'Entry qualifications, subject requirements, and selection cut-offs are not specified in this supplied program directory. Confirm current requirements with Bolgatanga Technical University before applying.'


def trait_for(title):
    title = title.lower()
    if any(word in title for word in ('data communication', 'statistics', 'computing')):
        return CareerPath.Trait.TECH
    if 'medical' in title:
        return CareerPath.Trait.PEOPLE
    if 'industrial art' in title:
        return CareerPath.Trait.CREATIVE
    if any(word in title for word in ('account', 'tourism', 'marketing', 'management', 'hospitality', 'catering', 'banking', 'secretaryship')):
        return CareerPath.Trait.BUSINESS
    return CareerPath.Trait.PRACTICAL


class Command(BaseCommand):
    help = 'Import all 57 program/pathway listings from the supplied Bolgatanga Technical University PDF.'

    @transaction.atomic
    def handle(self, *args, **options):
        rows = json.loads((Path(settings.BASE_DIR) / 'data/bolgatanga_programmes.json').read_text(encoding='utf-8'))
        if len(rows) != 57 or len({r['title'] for r in rows}) != 57:
            raise ValueError('Expected 57 unique program/pathway listings.')
        institution = Institution.objects.get(name__iexact='Bolgatanga Technical University')
        existing = {normalized(c.title): c for c in institution.courses.all()}
        paths = {path.trait: path for path in CareerPath.objects.all()}
        for trait, label in CareerPath.Trait.choices:
            if trait not in paths:
                paths[trait] = CareerPath.objects.create(trait=trait, title=label)
        added, updated = [], []
        fields = ['title', 'level', 'duration', 'faculty', 'department', 'core_requirements', 'elective_requirements', 'entry_requirements', 'additional_requirements', 'cutoff_point', 'cutoff_point_year', 'cutoff_point_system', 'cutoff_source_name', 'cutoff_source_url', 'cutoff_source_kind']
        for row in rows:
            mode = {
                'fulltime': 'Four-year full-time degree. Campus: Sumbrungu.',
                'topup': 'Weekend top-up degree. Campus: Sumbrungu. Top-up duration is not specified in the supplied directory.',
                'masters': 'Two-year Master of Science program.',
                'hnd': 'Full-time HND. Campus: Sumbrungu.' + (' Evening option: Bukere Campus.' if row['evening'] else ''),
            }[row['pathway']]
            notes = (
                f'{mode} {row["options"]} '
                'Source: supplied Bolgatanga Technical University programme directory, compiled 15 November 2026; compilation date is not an admissions cycle or independent verification date. '
                f'Publisher reference: {row["source_url"]} '
                'No selection cut-off is published in the supplied document. Confirm current availability and application conditions with the university.'
            )
            values = dict(
                title=row['title'], level=row['level'], duration=row['duration'], faculty='', department='',
                core_requirements='', elective_requirements='', entry_requirements=requirements_for(row), additional_requirements=notes,
                cutoff_point='', cutoff_point_year='', cutoff_point_system='',
                cutoff_source_name='Supplied Bolgatanga programme directory (compiled 15 November 2026)',
                cutoff_source_url=row['source_url'], cutoff_source_kind='document',
            )
            course = existing.get(normalized(row['title']))
            if course:
                for field, value in values.items():
                    setattr(course, field, value)
                updated.append(course)
            else:
                added.append(Course(institution=institution, career_path=paths[trait_for(row['title'])], **values))
        Course.objects.bulk_create(added)
        if updated:
            Course.objects.bulk_update(updated, fields)
        for trait in {trait_for(r['title']) for r in rows}:
            paths[trait].institutions.add(institution)
        saved = {course.title: course for course in institution.courses.all()}
        for row in rows:
            course = saved[row['title']]
            if course.cutoff_point or course.level != row['level'] or course.duration != row['duration'] or course.entry_requirements != requirements_for(row):
                raise ValueError(f'Import check failed: {row["title"]}')
        self.stdout.write(self.style.SUCCESS(f'Imported and checked all 57 listings: {len(added)} created, {len(updated)} updated. Total: {len(saved)}. Page: /institutions/{institution.id}'))
