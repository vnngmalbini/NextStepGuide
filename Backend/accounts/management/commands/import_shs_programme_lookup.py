"""Import the follow-up PDF's reviewed programme lists into existing SHS records."""
import json
from collections import defaultdict
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import connection, transaction

from accounts.models import Institution, SHSProgramme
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
                cursor.execute('SELECT pg_advisory_xact_lock(%s)', [2026112001])

        rows = json.loads((Path(settings.BASE_DIR) / 'data/shs_programme_lookup.json').read_text(encoding='utf-8'))
        schools = Institution.objects.filter(type=Institution.Type.SCHOOL)
        indexed = defaultdict(list)
        for pk, name, region in schools.values_list('pk', 'name', 'region'):
            indexed[(' '.join(name.split()), region)].append(pk)
        through = Institution.shs_programmes.through
        existing = defaultdict(set)
        for school_id, key in through.objects.values_list('institution_id', 'shsprogramme__source_key'):
            existing[school_id].add(key)
        from careers.models import Course

        public_course_schools = set(Course.objects.filter(
            public_course_query(), institution__type=Institution.Type.SCHOOL,
        ).values_list('institution_id', flat=True))
        reviews = []
        expected = {}
        additions = {}
        titles = {}
        for row in rows:
            ids = indexed[(' '.join(row['name'].split()), row['region'])]
            reason = row['review']
            if not reason and len(ids) != 1:
                reason = 'The name and region did not identify exactly one directory record.'
            if reason:
                reviews.append({'record': row['record'], 'name': row['name'], 'region': row['region'], 'reason': reason})
                continue
            school_id = ids[0]
            # The supplementary listing uses the full spelling of SHS Select's Agric label.
            programmes = ['Agric' if title == 'Agriculture' else title for title in row['programmes']]
            keys = {title.casefold() for title in programmes}
            if (existing[school_id] and not keys.issubset(existing[school_id])) or school_id in public_course_schools:
                reviews.append({'record': row['record'], 'name': row['name'], 'region': row['region'], 'reason': 'The school already has a different programme listing.'})
                continue
            expected[school_id] = keys
            additions[school_id] = keys - existing[school_id]
            titles.update((title.casefold(), title) for title in programmes)

        pending_keys = set().union(*additions.values())
        if options['apply'] and pending_keys:
            ids = dict(SHSProgramme.objects.filter(source_key__in=pending_keys).values_list('source_key', 'pk'))
            created = SHSProgramme.objects.bulk_create([
                SHSProgramme(source_key=key, title=titles[key]) for key in sorted(pending_keys - ids.keys())
            ])
            ids.update((programme.source_key, programme.pk) for programme in created)
            through.objects.bulk_create([
                through(institution_id=school_id, shsprogramme_id=ids[key])
                for school_id, keys in additions.items() for key in keys
            ])
            saved = defaultdict(set)
            for school_id, key in through.objects.filter(institution_id__in=expected).values_list('institution_id', 'shsprogramme__source_key'):
                saved[school_id].add(key)
            if any(not keys.issubset(saved[school_id]) for school_id, keys in expected.items()):
                raise CommandError('Programme links failed verification. The import was rolled back.')

        summary = {
            'matched': len(expected),
            'schools_to_update': sum(bool(keys) for keys in additions.values()),
            'programme_links_to_add': sum(map(len, additions.values())),
            'records_needing_review': len(reviews),
            'applied': options['apply'],
        }
        if options['report']:
            options['report'].write_text(json.dumps({**summary, 'reviews': reviews}, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        self.stdout.write(json.dumps(summary))
