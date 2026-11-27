"""Inventory content evidence without claiming a source is independently verified."""
import json
from collections import Counter
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from accounts.models import Institution
from careers.models import Course, Opportunity, Scholarship
from careers.management.commands.import_ug_programs import normalized, program_title
from careers.management.commands.knust_undergraduate_programs import KNUST_PROGRAMS, KNUST_LOOKUP_NAME
from stories.models import Story


class Command(BaseCommand):
    help = 'Audit content sources; optionally record matching supplied admissions documents.'

    def add_arguments(self, parser):
        parser.add_argument('--record-document-sources', action='store_true')
        parser.add_argument('--output', required=True)

    @transaction.atomic
    def handle(self, *args, **options):
        courses = list(Course.objects.select_related('institution').all())
        if options['record_document_sources']:
            data_dir = Path(settings.BASE_DIR) / 'data'
            ug = {program_title(r): r for r in json.loads((data_dir / 'ug_undergraduate_cutoffs.json').read_text(encoding='utf-8'))}
            ucc = {r['title']: r for r in json.loads((data_dir / 'ucc_undergraduate_cutoffs.json').read_text(encoding='utf-8'))}
            knust = {normalized(p['title']): p for p in KNUST_PROGRAMS}
            changed = []
            for course in courses:
                name = course.institution.name
                source = None
                if name == 'University of Ghana' and course.title in ug:
                    row = ug[course.title]
                    if course.cutoff_point == row['first_choice'] and course.cutoff_point_year == 'Academic year not specified':
                        source = ('Supplied UG undergraduate cut-off PDF (academic year not stated)', 'https://admissions.ug.edu.gh/undergraduate/cut-off')
                        course.core_requirements = ''
                        course.elective_requirements = row['subjects']
                        course.entry_requirements = row['subjects'] or 'Full subject requirements are not provided in this cut-off document. Confirm with UG admissions.'
                elif name == 'University of Cape Coast' and course.title in ucc:
                    row = ucc[course.title]
                    if course.cutoff_point == row['cutoff_point'] and course.cutoff_point_year == '2026/2027 · AWAITING (2025)':
                        source = ('Supplied UCC cut-off PDF: 2026/2027, AWAITING (2025)', 'https://admissions.ucc.edu.gh/catalogue/programme/cut-off-points')
                        course.core_requirements = course.elective_requirements = ''
                        course.entry_requirements = 'Subject requirements are not listed in this cut-off PDF. Confirm with UCC admissions.'
                elif name == KNUST_LOOKUP_NAME:
                    row = knust.get(normalized(course.title))
                    if row and course.cutoff_point == row['cutoff_point'] and course.cutoff_point_year == row['cutoff_point_year'] and course.cutoff_point:
                        source = ('Supplied KNUST undergraduate entry guide: 2024/2025 cut-offs', '')
                if source:
                    course.cutoff_source_name, course.cutoff_source_url = source
                    course.cutoff_source_kind = 'document'
                    changed.append(course)
            if changed:
                Course.objects.bulk_update(changed, ['cutoff_source_name', 'cutoff_source_url', 'cutoff_source_kind', 'core_requirements', 'elective_requirements', 'entry_requirements'])
            self.stdout.write(f'Recorded document sources for {len(changed)} matching records; no independent verification claimed.')
        scholarships = list(Scholarship.objects.all())
        if options['record_document_sources']:
            incomplete = [s for s in scholarships if not s.source_url or not s.source_name.strip() or not s.last_verified_at]
            for scholarship in incomplete:
                scholarship.needs_review = True
                scholarship.verification_status = Scholarship.VerificationStatus.NEEDS_VERIFICATION
            if incomplete:
                Scholarship.objects.bulk_update(incomplete, ['needs_review', 'verification_status'])
        opportunities = list(Opportunity.objects.all())
        report = {
            'generated_at': timezone.now().isoformat(),
            'scope': 'Database evidence inventory, not certification or independent verification of every factual claim.',
            'courses': {
                'total': len(courses), 'source_kinds': dict(Counter(c.cutoff_source_kind for c in courses)),
                'cutoffs_without_recorded_source': [dict(institution=c.institution.name, title=c.title) for c in courses if c.cutoff_point and c.cutoff_source_kind == 'unrecorded'],
                'cutoffs_without_academic_year': [c.title for c in courses if c.cutoff_point and (not c.cutoff_point_year or 'not specified' in c.cutoff_point_year.lower())],
            },
            'institutions': {'total': Institution.objects.count(), 'note': 'Legacy source descriptions and dates do not establish accreditation or verification of every program.'},
            'scholarships': {
                'total': len(scholarships),
                'missing_source_or_review_date': [s.title for s in scholarships if not s.source_url or not s.source_name.strip() or not s.last_verified_at],
                'marked_for_review': [s.title for s in scholarships if s.needs_review],
            },
            'opportunities': {'total': len(opportunities), 'without_provider_url': [o.title for o in opportunities if not o.url]},
            'stories': {'total': Story.objects.count(), 'note': 'Consent is tracked; independent identity, outcome, and image verification is not recorded in the story schema.'},
            'remaining_review': [
                'Check unsourced admissions claims, full subject requirements, program durations, and promotional descriptions against publisher documents.',
                'Verify story authenticity and photo provenance before presenting stories as verified testimonials.',
                'Verify career earnings, certification claims, mentor credentials, and institutional accreditation against dated primary sources.',
                'Review scholarship availability, sponsorship eligibility, fees, external links, learning-resource availability, and all remaining public copy.',
            ],
        }
        output = Path(options['output'])
        output.parent.mkdir(parents=True, exist_ok=True)
        output.write_text(json.dumps(report, indent=2) + '\n', encoding='utf-8')
        self.stdout.write(f'Audit written to {output}. Courses: {len(courses)}. Unsourced cut-offs: {len(report["courses"]["cutoffs_without_recorded_source"])}.')
