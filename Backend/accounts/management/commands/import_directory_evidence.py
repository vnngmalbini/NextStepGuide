"""Import reviewed directory evidence into existing institution IDs."""
import json
from collections import defaultdict
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import connection, transaction
from django.db.models import Count
from django.utils.dateparse import parse_datetime

from accounts.models import Institution, SHS_ELECTIVE_TITLES
from careers.models import CareerPath, Course
from programme_imports.fetch import validated_url
from programme_imports.models import ProgrammeOffering, ProgrammeRecord
from programme_imports.storage import fingerprint, normalized
from programme_imports.visibility import public_course_query


class Command(BaseCommand):
    help = __doc__

    def add_arguments(self, parser):
        parser.add_argument('--apply', action='store_true')
        parser.add_argument('--report', type=Path)

    @transaction.atomic
    def handle(self, *args, **options):
        apply = options['apply']
        if apply and connection.vendor == 'postgresql':
            with connection.cursor() as cursor:
                cursor.execute('SELECT pg_advisory_xact_lock(%s)', [2026112302])
        document = json.loads((Path(settings.BASE_DIR) / 'data/institution_directory_evidence.json').read_text(encoding='utf-8'))
        checked_at = parse_datetime(document['checked_at'])
        rows = {row['id']: row for row in document['institutions']}
        if len(rows) != len(document['institutions']) or not checked_at:
            raise CommandError('Evidence contains duplicate institution IDs or an invalid date.')
        institutions = Institution.objects.order_by('name', 'type', 'pk')
        targets = institutions.filter(pk__in=rows).order_by('pk')
        if apply:
            targets = targets.select_for_update()
        targets = {str(item.pk): item for item in targets}
        if set(targets) != set(rows):
            raise CommandError('One or more reviewed institution IDs are missing.')

        by_title = defaultdict(list)
        records = {}
        for course in Course.objects.filter(institution_id__in=targets).select_related('import_record').prefetch_related('offerings'):
            by_title[(str(course.institution_id), normalized(course.title))].append(course)
            if hasattr(course, 'import_record'):
                records[(str(course.institution_id), course.import_record.identity)] = course.import_record

        logos, new_courses, new_records, new_offers, updated_offers = [], [], [], [], []
        reviews = defaultdict(list)
        programme_updates = set()
        published = defaultdict(int)
        path = CareerPath.objects.filter(title='Institution programme listings', trait__isnull=True).order_by('id').first()
        if path is None:
            path = CareerPath(title='Institution programme listings', trait=None)

        for key, row in rows.items():
            institution = targets[key]
            if (institution.name, institution.type, institution.region) != (row['name'], row['type'], row['region']):
                raise CommandError(f'Identity changed since evidence review for institution {key}.')
            logo = row.get('logo')
            if logo:
                validated_url(logo['source_url'])
                self.stage_logo(institution, logo, logos, reviews[key])

            seen = set()
            for item in row.get('programmes', []):
                title, level, qualification = item['title'], item['level'], item['qualification']
                source = validated_url(item['source_url'])
                identity = fingerprint(title, qualification)
                if identity in seen or level not in Course.Level.values:
                    raise CommandError(f'Invalid or duplicate reviewed programme for {institution.name}: {title}')
                seen.add(identity)
                record = records.get((key, identity))
                matches = by_title[(key, normalized(title))]
                if len(matches) > 1 or (record and record.course_id not in {match.pk for match in matches}):
                    reviews[key].append(f'Multiple or inconsistent programme matches for {title}.')
                    continue
                course = matches[0] if matches else None
                if course:
                    record = getattr(course, 'import_record', None)
                    if course.level != level or (record and record.publication_status != 'published'):
                        reviews[key].append(f'Existing level or editorial publication status needs review for {title}.')
                        continue
                else:
                    course = Course(institution=institution, career_path=path, title=title, level=level,
                                    duration=item.get('duration') or None, faculty=item.get('faculty', ''))
                    new_courses.append(course)
                    published[key] += 1
                    programme_updates.add(key)
                if record is None:
                    new_records.append(ProgrammeRecord(
                        course_id=course.pk, institution=institution, identity=identity, qualification=qualification,
                        last_checked_at=checked_at, publication_status='published', created_by_import=not matches,
                    ))
                    programme_updates.add(key)

                details = {field: item.get(field, '') for field in ('campus', 'study_mode', 'entry_route', 'duration', 'admission_year')}
                details['specialisations'] = item.get('specialisations', [])
                offer_id = fingerprint(details['campus'], details['study_mode'], details['entry_route'])
                existing_offer = next((offer for offer in course.offerings.all() if offer.identity == offer_id), None) if matches else None
                if existing_offer:
                    if any(getattr(existing_offer, field) not in ('', [], value) for field, value in details.items() if value):
                        reviews[key].append(f'An existing offering has different published details for {title}.')
                        continue
                    blanks = {
                        field: value for field, value in details.items()
                        if value and not getattr(existing_offer, field)
                    }
                    if source not in existing_offer.source_urls or blanks:
                        existing_offer.source_urls = list(dict.fromkeys([*existing_offer.source_urls, source]))
                        for field, value in blanks.items():
                            setattr(existing_offer, field, value)
                        existing_offer.last_checked_at = checked_at
                        updated_offers.append(existing_offer)
                        programme_updates.add(key)
                else:
                    new_offers.append(ProgrammeOffering(
                        course_id=course.pk, identity=offer_id, source_urls=[source],
                        last_checked_at=checked_at, managed_snapshot=details, **details,
                    ))
                    programme_updates.add(key)

        if apply:
            if new_courses and path._state.adding:
                path.save()
            Institution.objects.bulk_update(logos, ['logo_url'])
            Course.objects.bulk_create(new_courses)
            ProgrammeRecord.objects.bulk_create(new_records)
            ProgrammeOffering.objects.bulk_create(new_offers)
            ProgrammeOffering.objects.bulk_update(updated_offers, [
                'source_urls', 'last_checked_at', 'campus', 'study_mode', 'entry_route', 'duration', 'admission_year',
                'specialisations',
            ])

        logo_changes = {str(item.pk): item.logo_url for item in logos}
        course_counts = dict(Course.objects.filter(public_course_query()).order_by().values('institution_id').annotate(total=Count('pk')).values_list('institution_id', 'total'))
        shs_counts = dict(Institution.shs_programmes.through.objects.exclude(shsprogramme__title__in=SHS_ELECTIVE_TITLES).values('institution_id').annotate(total=Count('pk')).values_list('institution_id', 'total'))
        coverage = []
        for institution in institutions:
            key = str(institution.pk)
            row = rows.get(key, {})
            logo = logo_changes.get(key, institution.logo_url)
            logo_evidence = row.get('logo') or row.get('logo_pending') or {}
            count = course_counts.get(institution.pk, 0) + shs_counts.get(institution.pk, 0) + (0 if apply else published[key])
            coverage.append({
                'id': key, 'institution': institution.name, 'type': institution.type, 'region': institution.region,
                'logo': 'source recorded' if logo and (row.get('logo') or {}).get('path') == logo else
                        'existing logo provenance still needs review' if logo else 'no exact reusable logo verified',
                'logo_source_url': logo_evidence.get('source_url'),
                'logo_checked_on': checked_at.date().isoformat() if logo_evidence else None,
                'logo_review_reason': logo_evidence.get('reason'),
                'programmes': 'official evidence reviewed in this batch' if row.get('programmes') else
                              'existing listings need a fresh source review' if count else 'no verified programme list available',
                'listed_programmes': count, 'review_reasons': reviews[key],
            })
        summary = {
            'directory_records_audited': len(coverage), 'logos_to_add': len(logos),
            'institutions_with_programme_changes': len(programme_updates), 'programme_links_to_add': len(new_courses),
            'source_offerings_to_add': len(new_offers), 'source_offerings_to_update': len(updated_offers),
            'without_logo': sum(row['logo'] == 'no exact reusable logo verified' for row in coverage),
            'without_programmes': sum(not row['listed_programmes'] for row in coverage),
            'records_with_conflicts': sum(bool(row['review_reasons']) for row in coverage),
            'applied': apply,
        }
        if options['report']:
            options['report'].write_text(json.dumps({**summary, 'directory': coverage}, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        self.stdout.write(json.dumps(summary))

    def stage_logo(self, institution, logo, additions, reviews):
        path = logo['path']
        root = Path(settings.BASE_DIR).parent / 'Frontend/public/institution-logos'
        file = root / Path(path).name
        if path != f'/institution-logos/{file.name}' or not file.is_file():
            raise CommandError(f'Local logo unavailable for {institution.name}.')
        if institution.logo_url and institution.logo_url != path:
            reviews.append('A different existing logo is already linked.')
        elif not institution.logo_url:
            institution.logo_url = path
            additions.append(institution)
