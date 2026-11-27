"""Apply evidence-reviewed career pathways and report the public tertiary review queue."""
import json
from collections import defaultdict
from datetime import date
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import connection, transaction

from careers.models import Career, CareerPath, Course, ProgrammeCareerPathway
from programme_imports.fetch import validated_url
from programme_imports.visibility import public_course_query


class Command(BaseCommand):
    help = __doc__

    def add_arguments(self, parser):
        parser.add_argument('--apply', action='store_true')
        parser.add_argument('--report', type=Path)

    @transaction.atomic
    def handle(self, *args, **options):
        if options['apply'] and connection.vendor == 'postgresql':
            with connection.cursor() as cursor:
                cursor.execute('SELECT pg_advisory_xact_lock(%s)', [2026112601])
        source = json.loads((Path(settings.BASE_DIR) / 'data/programme_career_evidence.json').read_text(encoding='utf-8'))
        courses = Course.objects.filter(public_course_query()).exclude(institution__type='school').exclude(
            level=Course.Level.SECONDARY,
        ).select_related('institution').order_by('institution__name', 'title', 'pk')
        by_key = defaultdict(list)
        for course in courses:
            by_key[course.institution.name, course.title, course.level].append(course)

        by_title = defaultdict(list)
        for career in Career.objects.all():
            by_title[career.title.casefold()].append(career)
        for profile in source.get('profiles', []):
            title = profile['title']
            aliases = [title, *profile['aliases']]
            found = [career for alias in aliases for career in by_title[alias.casefold()]]
            if len(found) > 1:
                raise CommandError(f'Multiple catalogue profiles match {title}')
            if found:
                by_title[title.casefold()] = found
                continue
            field = CareerPath.objects.get(title=profile['field'])
            career = Career(career_path=field, title=title, summary=profile['summary'], day_to_day=profile['day_to_day'])
            career.full_clean()
            if options['apply']:
                career.save()
            by_title[title.casefold()] = [career]

        existing = set(ProgrammeCareerPathway.objects.values_list('course_id', 'career_id'))
        planned = set()
        unresolved = []
        added = 0
        for group in source['groups']:
            defaults = {
                'source_url': validated_url(group['source_url']),
                'evidence': group['evidence'],
                'checked_on': date.fromisoformat(source['checked_on']),
                'requirement': group.get('requirement', ''),
                'requirement_url': validated_url(group['requirement_url']) if group.get('requirement_url') else '',
            }
            for institution in group['institutions']:
                for title in group['programmes']:
                    matched = by_key[institution, title, group['level']]
                    if len(matched) != 1:
                        unresolved.append({'institution': institution, 'programme': title, 'matches': len(matched)})
                        continue
                    course = matched[0]
                    for role in group['careers']:
                        records = by_title[role.casefold()]
                        if len(records) != 1:
                            raise CommandError(f'Expected one catalogue profile for {role}; found {len(records)}')
                        career = records[0]
                        key = course.pk, career.pk
                        if key in planned:
                            raise CommandError(f'Duplicate evidence for {institution}, {title}, {role}')
                        planned.add(key)
                        if options['apply']:
                            ProgrammeCareerPathway.objects.update_or_create(course=course, career=career, defaults=defaults)
                        added += key not in existing

        covered = {course_id for course_id, _ in planned | existing}
        pending = [
            {'id': str(course.pk), 'institution': course.institution.name, 'programme': course.title, 'level': course.level}
            for course in courses if course.pk not in covered
        ]
        report = {
            'institutions_with_programmes': len({course.institution_id for course in courses}),
            'published_programmes': len(courses),
            'links_in_evidence_register': len(planned),
            'new_links': added,
            'applied': options['apply'],
            'unresolved_evidence_keys': unresolved,
            'programmes_needing_evidence': pending,
        }
        if options['report']:
            options['report'].write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        self.stdout.write(f'{len(planned)} matched links, {added} new, {len(pending)} programmes need evidence.')
