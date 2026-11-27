"""Reconcile source-checked application fees with existing tertiary directory records."""
import json
from collections import defaultdict
from decimal import Decimal, InvalidOperation
from pathlib import Path

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.management.base import BaseCommand, CommandError
from django.db import connection, transaction

from accounts.models import AdmissionApplicationFee, Institution
from programme_imports.fetch import FetchError, validated_url


TERTIARY_TYPES = (
    Institution.Type.UNIVERSITY,
    Institution.Type.TECHNICAL_UNIVERSITY,
    Institution.Type.COLLEGE_OF_EDUCATION,
    Institution.Type.NURSING_TRAINING_COLLEGE,
)


class Command(BaseCommand):
    help = __doc__

    def add_arguments(self, parser):
        parser.add_argument('--apply', action='store_true')
        parser.add_argument('--report', type=Path)

    @transaction.atomic
    def handle(self, *args, **options):
        if options['apply'] and connection.vendor == 'postgresql':
            with connection.cursor() as cursor:
                cursor.execute('SELECT pg_advisory_xact_lock(%s)', [2026112301])
        source = json.loads((Path(settings.BASE_DIR) / 'data/admission_application_fees.json').read_text(encoding='utf-8'))
        institutions = Institution.objects.filter(type__in=TERTIARY_TYPES).order_by('name', 'type', 'pk')
        by_name = defaultdict(list)
        for institution in institutions:
            by_name[institution.name].append(institution)
        existing = {
            (fee.institution_id, fee.intake, fee.applicant_category): fee
            for fee in AdmissionApplicationFee.objects.all()
        }
        additions, updates = [], []
        seen = set()
        fields = ('status', 'amount', 'currency', 'application_url', 'source_url', 'checked_on', 'notes')
        for group in source['groups']:
            for name in group['institutions']:
                if len(by_name[name]) != 1:
                    raise CommandError(f'The supplied name must identify one tertiary institution: {name}')
                institution = by_name[name][0]
                for values in group['fees']:
                    raw = {**group.get('defaults', {}), **values}
                    try:
                        amount = Decimal(raw['amount']) if raw.get('amount') is not None else None
                        status = raw.get('status', 'current')
                        currency = raw.get('currency', '')
                        if status == 'conflict':
                            if amount is not None or currency or not raw.get('notes'):
                                raise ValueError('A disputed fee requires notes and no chosen amount.')
                        elif amount is None or not amount.is_finite() or amount < 0 or (amount and (len(currency) != 3 or not currency.isascii() or not currency.isalpha() or currency != currency.upper())):
                            raise ValueError('A price requires a non-negative amount and a published currency.')
                        fee = AdmissionApplicationFee(
                            institution=institution, intake=raw['intake'], applicant_category=raw['applicant_category'],
                            status=status, amount=amount, currency=currency,
                            application_url=validated_url(raw['application_url']) if raw.get('application_url') else '',
                            source_url=validated_url(raw['source_url']), checked_on=source['checked_on'], notes=raw.get('notes', ''),
                        )
                        fee.full_clean(validate_unique=False, validate_constraints=False)
                    except (InvalidOperation, FetchError, ValueError, ValidationError) as error:
                        raise CommandError(f'Invalid application fee for {name}: {error}') from None
                    key = (fee.institution_id, fee.intake, fee.applicant_category)
                    if key in seen:
                        raise CommandError(f'Duplicate source key for {name}, {fee.intake}, {fee.applicant_category}')
                    seen.add(key)
                    previous = existing.get(key)
                    if previous is None:
                        additions.append(fee)
                    elif any(getattr(fee, field) != getattr(previous, field) for field in fields):
                        fee.pk = previous.pk
                        updates.append(fee)
                    existing[key] = fee
        if options['apply']:
            AdmissionApplicationFee.objects.bulk_create(additions)
            AdmissionApplicationFee.objects.bulk_update(updates, fields)

        statuses = defaultdict(set)
        for fee in existing.values():
            statuses[fee.institution_id].add(fee.status)
        report = defaultdict(list)
        for institution in institutions:
            found = statuses[institution.pk]
            entry = {'institution': institution.name, 'type': institution.type, 'id': str(institution.pk)}
            for status in sorted(found or {'unavailable'}):
                report[status].append(entry)
        summary = {
            'directory_records': len(institutions), 'with_current_fee': len(report['current']),
            'with_historical_fee': len(report['historical']), 'with_conflict': len(report['conflict']),
            'no_fee_evidence': len(report['unavailable']), 'fees_to_add': len(additions),
            'fees_to_update': len(updates), 'applied': options['apply'],
        }
        if options['report']:
            options['report'].write_text(json.dumps({**summary, 'institutions': dict(report)}, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        self.stdout.write(json.dumps(summary))
