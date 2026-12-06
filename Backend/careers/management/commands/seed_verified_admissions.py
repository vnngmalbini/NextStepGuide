"""Apply programme admission data verified against official sources.

Reads careers/data/verified_admissions.json and, for each record, updates the
matching Course (by exact institution name and title) with the official
cut-off, its source and academic year, and its verification status. Records
the official source does not cover are not invented: fields it does not state
stay blank and are listed in ``unverified_fields``. ``flags`` mark existing
records that conflict with, or are not supported by, an official source; they
change only the verification fields, never delete anything.

``programmes`` create programmes an official register lists for an institution
that does not have them yet (matched by institution name and title, so they
are never duplicated). ``institution_fixes`` correct an institution's type or
hide (never delete) entries that are not real institutions.

Idempotent: running it again changes nothing. Use --dry-run to print the
changes without writing them.
"""
import json
from datetime import date
from pathlib import Path

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from accounts.models import Institution
from careers.models import CareerPath, Course

DATA_FILE = Path(__file__).resolve().parents[2] / 'data' / 'verified_admissions.json'
VERIFIED = Course.VerificationStatus.VERIFIED


def load_data(path):
    data = json.loads(Path(path).read_text(encoding='utf-8'))
    sources = data.get('sources', {})
    for key, src in sources.items():
        for field in ('name', 'url', 'academic_year', 'retrieved'):
            if not src.get(field):
                raise CommandError(f'Source {key!r} is missing {field!r}.')
        if not src['url'].startswith('https://'):
            raise CommandError(f'Source {key!r} must have an HTTPS URL.')
    for kind in ('records', 'flags', 'fees', 'fee_flags', 'programmes', 'institution_fixes'):
        for item in data.get(kind, []):
            if item.get('source') not in sources:
                raise CommandError(f'{kind[:-1].title()} {item.get("match_title") or item.get("title") or item.get("name")!r} names unknown source {item.get("source")!r}.')
            if kind == 'records' and not item.get('cutoff_point'):
                raise CommandError(f'Record {item["match_title"]!r} has no cut-off; record only what the source states.')
            if kind == 'flags' and item.get('status') not in ('unverified', 'conflicting'):
                raise CommandError(f'Flag {item["match_title"]!r} must be unverified or conflicting.')
            if kind == 'programmes':
                if item.get('level') not in Course.Level.values:
                    raise CommandError(f'Programme {item.get("title")!r} has an unknown level {item.get("level")!r}.')
                if not item.get('career_path'):
                    raise CommandError(f'Programme {item.get("title")!r} needs a career_path.')
            if kind == 'fees' and not item.get('tuition_fee'):
                raise CommandError(f'Fee {item["match_title"]!r} has no amount; record only what the schedule states.')
    return data


def find_course(institution, title):
    matches = list(Course.objects.filter(institution__name=institution, title=title))
    if len(matches) > 1:
        return None, f'ambiguous: {len(matches)} courses titled {title!r} at {institution}'
    if not matches:
        return None, f'not found: {title!r} at {institution}'
    return matches[0], None


def record_changes(course, record, source):
    wanted = {
        'cutoff_point': record['cutoff_point'],
        'cutoff_point_year': source['academic_year'],
        'cutoff_point_system': record.get('cutoff_point_system', ''),
        'cutoff_source_name': source['name'],
        'cutoff_source_url': source['url'],
        'cutoff_source_kind': 'publisher',
        'verification_status': VERIFIED,
        # Once a sourced fee is on record, tuition is no longer unverified.
        'unverified_fields': sorted(f for f in record.get('unverified_fields', [])
                                    if not (f == 'tuition_fee' and course.tuition_fee)),
        'verification_notes': record.get('notes', ''),
        'last_verified_at': date.fromisoformat(source['retrieved']),
    }
    if record.get('set_title'):
        wanted['title'] = record['set_title']
    for field in ('tuition_fee', 'tuition_academic_year', 'tuition_source_url'):
        if record.get(field):
            wanted[field] = record[field]
    return {k: v for k, v in wanted.items() if getattr(course, k) != v}


def flag_changes(course, flag, source):
    wanted = {
        'verification_status': flag['status'],
        'verification_notes': flag['notes'],
        'last_verified_at': date.fromisoformat(source['retrieved']),
    }
    return {k: v for k, v in wanted.items() if getattr(course, k) != v}


def fee_changes(course, fee, source):
    # Fees only: the cut-off and the record's overall status are untouched.
    wanted = {
        'tuition_fee': fee['tuition_fee'],
        'tuition_academic_year': source['academic_year'],
        'tuition_source_url': source['url'],
        'unverified_fields': sorted(set(course.unverified_fields or []) - {'tuition_fee'}),
    }
    return {k: v for k, v in wanted.items() if getattr(course, k) != v}


def fee_flag_changes(course, flag, source):
    if course.tuition_fee:
        return {}
    wanted = {'unverified_fields': sorted(set(course.unverified_fields or []) | {'tuition_fee'})}
    return {k: v for k, v in wanted.items() if getattr(course, k) != v}


def find_institution(name):
    matches = list(Institution.objects.filter(name=name))
    if len(matches) != 1:
        return None, f'{"ambiguous" if matches else "not found"}: institution {name!r}'
    return matches[0], None


def institution_fix_changes(institution, fix, source):
    wanted = {}
    if fix.get('set_type'):
        wanted['type'] = fix['set_type']
    if fix.get('hide'):
        wanted['is_listed'] = False
    return {k: v for k, v in wanted.items() if getattr(institution, k) != v}


class Command(BaseCommand):
    help = 'Apply programme admission data verified against official sources (idempotent).'

    def add_arguments(self, parser):
        parser.add_argument('--data', default=str(DATA_FILE), help='Path to the verified data JSON file.')
        parser.add_argument('--dry-run', action='store_true', help='Print the changes without writing them.')

    def handle(self, *args, **options):
        data = load_data(options['data'])
        sources = data['sources']
        dry = options['dry_run']
        plan, problems = [], []

        for kind, items, changes_for in (('record', data.get('records', []), record_changes),
                                          ('flag', data.get('flags', []), flag_changes),
                                          ('fee', data.get('fees', []), fee_changes),
                                          ('fee flag', data.get('fee_flags', []), fee_flag_changes)):
            for item in items:
                course, problem = find_course(item['institution'], item['match_title'])
                if problem and item.get('set_title'):
                    # Already renamed by an earlier run: match the corrected title.
                    course, retry = find_course(item['institution'], item['set_title'])
                    problem = retry and problem
                if problem:
                    problems.append(f'{kind} {problem}')
                    continue
                changes = changes_for(course, item, sources[item['source']])
                if changes:
                    plan.append((kind, course, changes))

        # New programmes from an official register; never duplicated.
        creations, fixes = [], []
        paths = {p.title: p for p in CareerPath.objects.all()}
        for item in data.get('programmes', []):
            institution, problem = find_institution(item['institution'])
            if problem:
                problems.append(f'programme {problem}')
                continue
            if item['career_path'] not in paths:
                problems.append(f'programme career path not found: {item["career_path"]!r}')
                continue
            if Course.objects.filter(institution=institution, title=item['title']).exists():
                continue
            creations.append((institution, item))
        for item in data.get('institution_fixes', []):
            institution, problem = find_institution(item['name'])
            if problem:
                problems.append(f'institution fix {problem}')
                continue
            changes = institution_fix_changes(institution, item, sources[item['source']])
            if changes:
                fixes.append((institution, changes))

        prefix = 'DRY RUN: would update' if dry else 'Updated'
        for kind, course, changes in plan:
            fields = ', '.join(sorted(changes))
            self.stdout.write(f'{prefix} {kind}: {course.institution.name} | {course.title} -> {fields}')
            if 'cutoff_point' in changes:
                self.stdout.write(f'    cut-off: {course.cutoff_point or "(blank)"!s} -> {changes["cutoff_point"]}')
            if 'title' in changes:
                self.stdout.write(f'    title: {course.title} -> {changes["title"]}')
            if 'tuition_fee' in changes:
                self.stdout.write(f'    tuition: {course.tuition_fee or "(blank)"} -> {changes["tuition_fee"]}')
            if 'verification_status' in changes:
                self.stdout.write(f'    status: {course.verification_status} -> {changes["verification_status"]}')
        create_prefix = 'DRY RUN: would create' if dry else 'Created'
        for institution, item in creations:
            self.stdout.write(f'{create_prefix} programme: {institution.name} | {item["title"]} ({item["level"]})')
        for institution, changes in fixes:
            self.stdout.write(f'{prefix} institution: {institution.name} -> {changes}')
        for problem in problems:
            self.stdout.write(self.style.WARNING(f'Skipped {problem}'))

        if not dry:
            with transaction.atomic():
                for _kind, course, changes in plan:
                    for field, value in changes.items():
                        setattr(course, field, value)
                    course.save(update_fields=list(changes))
                for institution, item in creations:
                    source = sources[item['source']]
                    Course.objects.create(
                        institution=institution,
                        career_path=paths[item['career_path']],
                        title=item['title'],
                        level=item['level'],
                        verification_status=VERIFIED,
                        unverified_fields=sorted(item.get('unverified_fields', [])),
                        verification_notes=item.get('notes', ''),
                        last_verified_at=date.fromisoformat(source['retrieved']),
                    )
                for institution, changes in fixes:
                    for field, value in changes.items():
                        setattr(institution, field, value)
                    institution.save(update_fields=list(changes))

        verb = 'would change' if dry else 'changed'
        total = sum(len(data.get(k, [])) for k in ('records', 'flags', 'fees', 'fee_flags', 'programmes', 'institution_fixes'))
        done = len(plan) + len(creations) + len(fixes)
        self.stdout.write(self.style.SUCCESS(
            f'{len(plan)} course(s) {verb}; {len(creations)} programme(s) {"would be " if dry else ""}created; '
            f'{len(fixes)} institution(s) {verb}; {len(problems)} skipped; {total - done - len(problems)} already up to date.'
        ))
