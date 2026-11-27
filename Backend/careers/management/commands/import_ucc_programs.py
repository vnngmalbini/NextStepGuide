"""Import the supplied UCC PDF's 2026/2027 AWAITING (2025) program list."""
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


def trait_for(title):
    text = title.lower()
    if text.startswith('b.ed.') or any(word in text for word in (
        'nursing', 'midwifery', 'medical', 'medicine', 'optometry', 'pharmacy',
        'nutrition', 'dietetics', 'psychology', 'diagnostic', 'opticianry',
        'biomedical', 'health', 'law', 'sport and exercise',
    )):
        return CareerPath.Trait.PEOPLE
    if any(word in text for word in ('computer', 'information technology', 'actuarial', 'mathematics', 'statistics')):
        return CareerPath.Trait.TECH
    if text.startswith('bcom') or any(word in text for word in ('economics', 'agribusiness', 'hospitality', 'tourism')):
        return CareerPath.Trait.BUSINESS
    if text.startswith('ba '):
        return CareerPath.Trait.CREATIVE
    return CareerPath.Trait.PRACTICAL


class Command(BaseCommand):
    help = 'Import all 103 UCC programs and 2026/2027 AWAITING (2025) cut-offs from the supplied PDF.'

    @transaction.atomic
    def handle(self, *args, **options):
        rows = json.loads((Path(settings.BASE_DIR) / 'data/ucc_undergraduate_cutoffs.json').read_text(encoding='utf-8'))
        if [r['number'] for r in rows] != list(range(1, 104)):
            raise ValueError('Expected all 103 consecutive PDF program numbers.')
        institution = Institution.objects.get(name__iexact='University of Cape Coast')
        existing = {normalized(c.title): c for c in institution.courses.all()}
        aliases = {'OD Optometry': 'Doctor of Optometry (OD)'}
        paths = {p.trait: p for p in CareerPath.objects.all()}
        for trait, label in CareerPath.Trait.choices:
            if trait not in paths:
                paths[trait] = CareerPath.objects.create(trait=trait, title=label)
        new, changed = [], []
        fields = ['title', 'level', 'cutoff_point', 'cutoff_point_year', 'cutoff_point_system', 'additional_requirements', 'cutoff_source_name', 'cutoff_source_url', 'cutoff_source_kind', 'core_requirements', 'elective_requirements', 'entry_requirements']
        source_note = (
            'Source: supplied UCC Cut-off Points PDF, transcribed from '
            'https://admissions.ucc.edu.gh/catalogue/programme/cut-off-points. '
            'Academic year: 2026/2027. Applicant category: AWAITING (2025), as labelled in the PDF. '
            'Cut-offs are guidance only; confirm current eligibility and subject requirements with UCC admissions.'
        )
        for row in rows:
            title = row['title']
            course = existing.get(normalized(title)) or existing.get(normalized(aliases.get(title, '')))
            values = dict(
                title=title, level=Course.Level.BACHELORS,
                cutoff_point=row['cutoff_point'], cutoff_point_year='2026/2027 · AWAITING (2025)',
                cutoff_source_name='Supplied UCC cut-off PDF: 2026/2027, AWAITING (2025)',
                cutoff_source_url='https://admissions.ucc.edu.gh/catalogue/programme/cut-off-points',
                cutoff_source_kind='document', core_requirements='', elective_requirements='',
                entry_requirements='Subject requirements are not listed in this cut-off PDF. Confirm with UCC admissions.',
                cutoff_point_system='UCC admission aggregate for AWAITING (2025) applicants. Lower aggregates are more competitive; published cut-offs are a guide only.',
                additional_requirements=source_note,
            )
            if course:
                for field, value in values.items():
                    setattr(course, field, value)
                changed.append(course)
            else:
                new.append(Course(
                    institution=institution, career_path=paths[trait_for(title)],
                    **values,
                ))
        Course.objects.bulk_create(new)
        if changed:
            Course.objects.bulk_update(changed, fields)
        for path in paths.values():
            path.institutions.add(institution)
        saved = {c.title: c for c in institution.courses.all()}
        for row in rows:
            course = saved[row['title']]
            if course.cutoff_point != row['cutoff_point'] or course.cutoff_point_year != '2026/2027 · AWAITING (2025)':
                raise ValueError(f'Import verification failed: {row["title"]}')
        self.stdout.write(self.style.SUCCESS(
            f'Imported and verified all 103 PDF programs: {len(new)} created, {len(changed)} updated. '
            f'University of Cape Coast now has {len(saved)} programs.'
        ))
