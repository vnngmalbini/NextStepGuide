"""Load the school and programme listings from the supplied SHS Select PDF."""
import json
import re
import unicodedata
from collections import Counter, defaultdict
from difflib import SequenceMatcher
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import connection, transaction

from accounts.models import Institution, SHSProgramme


def text_key(value):
    ascii_text = unicodedata.normalize('NFKD', value or '').encode('ascii', 'ignore').decode()
    return ' '.join(re.findall(r'[a-z0-9]+', ascii_text.lower().replace("'", '')))


def school_key(value):
    value = re.sub(r'\s*\([^()]+\)\s*$', '', value)
    key = text_key(value)
    for pattern, replacement in (
        (r'\b(?:shs|s h s|snr high|sr high|senor high|senior secondary|senior high)\b', 'senior high'),
        (r'\b(?:shts|s h t s)\b', 'senior high technical'),
        (r'\btech\b', 'technical'),
        (r'\binst\b', 'institute'),
        (r'\bpresby\b', 'presbyterian'),
        (r'\bcomm\b', 'community'),
        (r'\bst\b', 'saint'),
        (r'\bmem\b', 'memorial'),
        (r'\bmeth\b', 'methodist'),
        (r'\btrg\b', 'training'),
        (r'\bcentre\b', 'center'),
        (r'\b(?:techncal|technial)\b', 'technical'),
        (r'\bagric\b', 'agriculture'),
        (r'\bcath\b', 'catholic'),
        (r'\bsec\b', 'secondary'),
        (r'\bsch\b', 'school'),
        (r'\bschool\b', ''),
    ):
        key = re.sub(pattern, replacement, key)
    return ' '.join(key.split())


def region_key(value):
    return text_key(value).removesuffix(' region').replace('brong ahafo', 'bono')


def stem(key):
    generic = {'senior', 'high', 'secondary', 'technical', 'institute', 'college', 'community', 'day', 'school', 'vocational'}
    return ' '.join(word for word in key.split() if word not in generic)


def locality_matches(left, right):
    return bool(left and right and (
        left == right
        or f' {left} ' in f' {right} '
        or f' {right} ' in f' {left} '
        or (min(len(left), len(right)) >= 5 and SequenceMatcher(None, left, right).ratio() >= .85)
    ))


def school_candidates(row, schools):
    location_parts = row['location'].split(',')
    source_locality = text_key(location_parts[0])
    region = region_key(row['region'])
    name, separator, qualifier = row['name'].rpartition(',')
    qualifiers = [text_key(part) for part in location_parts]
    name = school_key(name if separator and any(locality_matches(text_key(qualifier), part) for part in qualifiers) else row['name'])
    exact = [s for s in schools if s['name_key'] == name]
    compatible = [s for s in exact if not s['region_key'] or s['region_key'] == region]
    if compatible:
        local = [s for s in compatible if locality_matches(source_locality, s['locality_key'])]
        if len(local) == 1:
            return local, True
        return compatible, len(compatible) == 1
    if exact:
        historical_regions = {'savannah': 'northern', 'north east': 'northern', 'oti': 'volta', 'western north': 'western'}
        local = [s for s in exact if s['region_key'] == historical_regions.get(region)
                 and locality_matches(source_locality, s['locality_key'])]
        if len(local) == 1:
            return local, True
        return exact, False

    source_stem = stem(name)
    source_words = set(source_stem.split())
    source_is_high = 'senior high' in name
    candidates = []
    strong = []
    for school in schools:
        if school['region_key'] and school['region_key'] != region:
            continue
        other = school['stem']
        if not other or not source_stem:
            continue
        other_words = set(other.split())
        same_location = locality_matches(source_locality, school['locality_key'])
        existing_is_high = 'senior high' in school['name_key']
        # A standalone technical institute can coexist with a senior high school in the same town.
        if ('technical institute' in name and existing_is_high
                or 'technical institute' in school['name_key'] and source_is_high):
            continue
        similarity = SequenceMatcher(None, source_stem, other, autojunk=False).ratio()
        if source_is_high and existing_is_high and (
            source_stem == other
            or same_location and similarity >= .85
        ):
            strong.append(school)
        if (source_stem == other or similarity >= .83
                or same_location and similarity >= .58
                or (min(len(source_words), len(other_words)) >= 2 and (source_words <= other_words or other_words <= source_words))):
            candidates.append(school)
    if len(strong) == 1 and len(candidates) == 1:
        return strong, True
    return candidates, False


class Command(BaseCommand):
    help = 'Reconcile SHS Select PDF listings. Defaults to a read-only dry run.'

    def add_arguments(self, parser):
        parser.add_argument('--apply', action='store_true')
        parser.add_argument('--report', type=Path)

    @transaction.atomic
    def handle(self, *args, **options):
        if options['apply'] and connection.vendor == 'postgresql':
            # Serialize this import, including the creation of schools with new source identities.
            with connection.cursor() as cursor:
                cursor.execute('SELECT pg_advisory_xact_lock(%s)', [2026112001])

        data_dir = Path(settings.BASE_DIR) / 'data'
        rows = json.loads((data_dir / 'shs_programmes.json').read_text(encoding='utf-8'))
        reviewed_matches = json.loads((data_dir / 'shs_reviewed_matches.json').read_text(encoding='utf-8'))
        if len(rows) != 956 or sum(row['count'] for row in rows) != 6413:
            raise CommandError('The extracted totals do not match the PDF cover.')
        seed_locations = defaultdict(set)
        for entry in json.loads((data_dir / 'shs_parsed.json').read_text(encoding='utf-8')):
            if entry.get('location'):
                seed_locations[(entry['school'], region_key(entry.get('region')))].add(text_key(entry['location']))

        schools = list(Institution.objects.filter(type=Institution.Type.SCHOOL).values(
            'id', 'name', 'location', 'region', 'shs_source_key', 'shs_category',
        ))
        by_source = {}
        for school in schools:
            school['name_key'] = school_key(school['name'])
            school['region_key'] = region_key(school['region'])
            school['stem'] = stem(school['name_key'])
            locations = seed_locations[(school['name'], school['region_key'])]
            school['locality_key'] = text_key(school['location'].split(',')[0]) if school['location'] else next(iter(locations)) if len(locations) == 1 else ''
            if school['shs_source_key']:
                by_source[school['shs_source_key']] = school

        plans = []
        reviews = []
        claims = Counter()
        seen_source_keys = set()
        for row in rows:
            row['region'] = row['location'].rsplit(',', 1)[-1].strip()
            row['source_key'] = row['name'].casefold() + ' | ' + row['location'].casefold()
            if row['source_key'] in seen_source_keys:
                raise CommandError(f"Duplicate source identity on PDF page {row['page']}.")
            seen_source_keys.add(row['source_key'])
            if row['count'] != len(row['programmes']) or len(set(map(str.casefold, row['programmes']))) != row['count']:
                reviews.append({'school': row['name'], 'page': row['page'], 'reason': 'Programme count or duplicate label'})
                continue
            existing = by_source.get(row['source_key'])
            if not existing:
                if row['name'] in reviewed_matches:
                    reviewed_name, reviewed_region = reviewed_matches[row['name']]
                    candidates = [s for s in schools if s['name'] == reviewed_name and s['region'] == reviewed_region]
                    dependable = len(candidates) == 1
                    if not candidates:
                        reviews.append({'school': row['name'], 'page': row['page'], 'reason': 'Reviewed target missing from this database', 'candidate': reviewed_name})
                        continue
                else:
                    candidates, dependable = school_candidates(row, schools)
                if candidates and not dependable:
                    reviews.append({
                        'school': row['name'], 'location': row['location'], 'page': row['page'],
                        'reason': 'Possible existing match',
                        'candidates': [{k: s[k] for k in ('id', 'name', 'location', 'region', 'locality_key')} for s in candidates],
                    })
                    continue
                existing = candidates[0] if dependable else None
                if existing and existing['shs_source_key']:
                    reviews.append({'school': row['name'], 'page': row['page'], 'reason': 'Existing school already assigned to another source entry'})
                    continue
            if existing:
                claims[existing['id']] += 1
            plans.append((row, existing))

        programmes = dict(SHSProgramme.objects.values_list('source_key', 'id'))
        links = set(Institution.shs_programmes.through.objects.values_list('institution_id', 'shsprogramme_id'))
        planned_links = []
        totals = Counter(matched=0, schools_to_add=0, schools_to_update=0, programme_links_to_add=0)
        for row, school in plans:
            if school and claims[school['id']] > 1:
                reviews.append({'school': row['name'], 'page': row['page'], 'reason': 'Multiple PDF entries claim the same existing school', 'candidate': school['name']})
                continue
            school_id = school['id'] if school else None
            pending = [title for title in row['programmes'] if not school or (school_id, programmes.get(title.casefold())) not in links]
            totals['programme_links_to_add'] += len(pending)
            if school:
                totals['matched'] += 1
                totals['schools_to_update'] += bool(pending or not school['shs_source_key'] or not school['shs_category'])
            else:
                totals['schools_to_add'] += 1
            planned_links.append((row, school, pending))

        if options['apply']:
            self.apply_plan(planned_links, programmes)

        numbered = sorted({title for row in rows for title in row['programmes'] if re.search(r' \(\d+\)$', title)})
        report = {**totals, 'schools_needing_review': len(reviews), 'reviews': reviews, 'numbered_programme_labels_preserved': numbered}
        if options['report']:
            options['report'].write_text(json.dumps(report, ensure_ascii=False, default=str, indent=2) + '\n', encoding='utf-8')
        self.stdout.write(json.dumps({**totals, 'schools_needing_review': len(reviews), 'applied': options['apply']}))

    def apply_plan(self, plans, programmes):
        new_titles = {
            title.casefold(): title for _, _, pending in plans for title in pending
            if title.casefold() not in programmes
        }
        created_programmes = SHSProgramme.objects.bulk_create([
            SHSProgramme(source_key=key, title=title) for key, title in new_titles.items()
        ])
        programmes.update((programme.source_key, programme.pk) for programme in created_programmes)
        new_schools = []
        updated_schools = []
        assignments = []
        expected_links = set()
        for row, school, pending in plans:
            source_key = row['source_key']
            if school:
                institution_id = school['id']
                if not school['shs_source_key'] or not school['shs_category']:
                    updated_schools.append(Institution(
                        pk=institution_id, shs_source_key=source_key,
                        shs_category=school['shs_category'] or row['category'],
                    ))
            else:
                new_school = Institution(
                    name=row['name'], type=Institution.Type.SCHOOL, region=row['region'],
                    location=row['location'], shs_category=row['category'], shs_source_key=source_key,
                )
                new_schools.append(new_school)
                institution_id = new_school.pk
            for title in pending:
                assignments.append(Institution.shs_programmes.through(
                    institution_id=institution_id, shsprogramme_id=programmes[title.casefold()],
                ))
            expected_links.update((institution_id, programmes[title.casefold()]) for title in row['programmes'])
        Institution.objects.bulk_create(new_schools, batch_size=200)
        Institution.objects.bulk_update(updated_schools, ['shs_source_key', 'shs_category'], batch_size=200)
        through = Institution.shs_programmes.through
        through.objects.bulk_create(assignments, batch_size=500)
        persisted = set(through.objects.values_list('institution_id', 'shsprogramme_id'))
        if not expected_links.issubset(persisted):
            raise CommandError('Saved school programme links do not match the PDF; rolling back.')
