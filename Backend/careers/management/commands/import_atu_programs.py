"""Import supplied ATU program scope using corrected official classifications and entry requirements."""
import json
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand
from django.db import transaction

from accounts.models import Institution
from careers.models import CareerPath, Course
from careers.management.commands.import_ug_programs import normalized

SOURCE_URL = 'https://atu.edu.gh/gradsch/wp-content/uploads/2026/05/ADMISSION-AD-2026-2027-ACADEMIC-YEAR.pdf'
SOURCE_NAME = 'ATU official 2026/2027 admissions publication: programs and general entry requirements'
REQUIREMENTS = {
    'btech': 'General four-year BTech entry: WASSCE credits (A1-C6) in English Language, Core Mathematics, Integrated Science, and three relevant electives; cumulative aggregate 36 or better. SSSCE passes (A-D) in the same core subjects and relevant electives; cumulative aggregate 24 or better. Departmental requirements also apply. These are general eligibility benchmarks, not individual program selection cut-offs.',
    'dual': 'ATU–NUIST four-year pathway: two years at ATU, Chinese-language training, and two years at NUIST. Minimum B3 in Elective Mathematics, in addition to the applicable general and departmental requirements. Confirm partnership conditions and current availability with ATU.',
    'topup': 'Relevant HND with at least Second-Class Lower Division. Other qualifications and departmental conditions must be checked in ATU’s official top-up requirements. This is a two-year top-up, not a four-year WASSCE-entry program.',
    'hnd': 'General HND entry: six WASSCE passes (A1-D7), including English Language, Core Mathematics, and Integrated Science (or Social Studies for Arts/Business), with at least three subjects at C6 or better. Relevant electives are required. SSSCE applicants need six passes (A-D), including the required core subjects, with at least three credits. Departmental requirements also apply.',
    'diploma': 'General diploma entry: five SSSCE/WASSCE passes including English Language and Core Mathematics; equivalent ICAS/Cambridge O-Level or GBCE passes are also listed. Confirm program-specific requirements with ATU.',
    'professional_diploma': 'Professional Diploma in Logistics and Transport (DILT): international Certificate in Logistics and Transport, HND/degree qualification, or an equivalent professional qualification. The official publication lists two semesters. This is not the general two-year WASSCE-entry diploma route described in the supplied summary.',
}


def trait_for(row):
    title = row['title'].lower()
    if any(s in title for s in ('computer', 'informatics', 'cyber', 'data science', 'statistics')):
        return CareerPath.Trait.TECH
    if any(s in title for s in ('medical', 'biomedical')):
        return CareerPath.Trait.PEOPLE
    if 'Business' in row['faculty'] or any(s in title for s in ('hospitality', 'hotel')):
        return CareerPath.Trait.BUSINESS
    if any(s in title for s in ('fashion', 'interior design', 'public relations')):
        return CareerPath.Trait.CREATIVE
    return CareerPath.Trait.PRACTICAL


class Command(BaseCommand):
    help = 'Import 52 reconciled ATU program/pathway listings; do not publish unsupported competitive cut-offs.'

    @transaction.atomic
    def handle(self, *args, **options):
        rows = json.loads((Path(settings.BASE_DIR) / 'data/atu_undergraduate_programmes.json').read_text(encoding='utf-8'))
        if len(rows) != 52 or len({r['title'] for r in rows}) != 52:
            raise ValueError('Expected 52 unique reconciled ATU listings.')
        institution = Institution.objects.get(name__iexact='Accra Technical University')
        existing = {normalized(c.title): c for c in institution.courses.all()}
        paths = {p.trait: p for p in CareerPath.objects.all()}
        for trait, label in CareerPath.Trait.choices:
            if trait not in paths:
                paths[trait] = CareerPath.objects.create(trait=trait, title=label)
        added, updated = [], []
        fields = ['title', 'level', 'duration', 'faculty', 'description', 'core_requirements', 'elective_requirements', 'entry_requirements', 'additional_requirements', 'cutoff_point', 'cutoff_point_year', 'cutoff_point_system', 'cutoff_source_name', 'cutoff_source_url', 'cutoff_source_kind']
        for row in rows:
            values = dict(
                title=row['title'], level=row['level'], duration=row['duration'], faculty=row['faculty'],
                description='', core_requirements='', elective_requirements='',
                entry_requirements=REQUIREMENTS[row['pathway']],
                additional_requirements=(
                    f'Source: {SOURCE_NAME}. {SOURCE_URL} '
                    'The supplied summary was checked against ATU publisher information; conflicting titles and entry routes were corrected. '
                    'Estimated competitive ranges in the summary are not official program cut-offs and have not been published as such. '
                    'Check https://atu.edu.gh/admission-overview/ for current admissions availability. '
                    f'Summary reference: {row["pdf_title"]}.'
                ),
                cutoff_point='', cutoff_point_year='', cutoff_point_system='',
                cutoff_source_name=SOURCE_NAME, cutoff_source_url=SOURCE_URL, cutoff_source_kind='publisher',
            )
            course = existing.get(normalized(row['title']))
            if course:
                for field, value in values.items():
                    setattr(course, field, value)
                updated.append(course)
            else:
                added.append(Course(institution=institution, career_path=paths[trait_for(row)], **values))
        Course.objects.bulk_create(added)
        if updated:
            Course.objects.bulk_update(updated, fields)
        for trait in {trait_for(r) for r in rows}:
            paths[trait].institutions.add(institution)
        saved = {c.title: c for c in institution.courses.all()}
        for row in rows:
            course = saved[row['title']]
            if course.cutoff_point or course.entry_requirements != REQUIREMENTS[row['pathway']] or course.duration != row['duration']:
                raise ValueError(f'Import verification failed: {row["title"]}')
        self.stdout.write(self.style.SUCCESS(f'Imported and checked 52 ATU listings: {len(added)} created, {len(updated)} updated. Total: {len(saved)}. No unsupported competitive cut-offs published.'))
