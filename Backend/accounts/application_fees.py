"""Publication rules for the reviewed admissions fee register."""
import calendar
import json
import re
from datetime import date
from decimal import Decimal
from functools import lru_cache
from pathlib import Path

from django.conf import settings
from django.utils import timezone


def fee_key(institution, intake, category, amount, currency, source_url, application_url, notes):
    return institution, intake, category, amount, currency, source_url, application_url, notes


@lru_cache(maxsize=1)
def reviewed_fees():
    register = json.loads((Path(settings.BASE_DIR) / 'data/admission_application_fees.json').read_text(encoding='utf-8'))
    keys = set()
    for group in register['groups']:
        for item in group['fees']:
            fee = {**group.get('defaults', {}), **item}
            if fee.get('status', 'current') != 'current' or fee.get('amount') is None:
                continue
            for name in group['institutions']:
                keys.add(fee_key(name, fee['intake'], fee['applicant_category'], Decimal(fee['amount']),
                                 fee.get('currency', ''), fee['source_url'], fee.get('application_url', ''), fee.get('notes', '')))
    return date.fromisoformat(register['checked_on']), keys


def current_intake(intake, today):
    cycle = re.fullmatch(r'(20\d{2})/(20\d{2})', intake)
    if cycle:
        start, end = map(int, cycle.groups())
        return end == start + 1 and today <= date(end, 7, 31)
    parts = intake.rsplit(' ', 1)
    if len(parts) == 2 and parts[0] in tuple(calendar.month_name)[1:] and re.fullmatch(r'20\d{2}', parts[1]):
        month = tuple(calendar.month_name).index(parts[0])
        year = int(parts[1])
        return today <= date(year, month, calendar.monthrange(year, month)[1])
    return False


def public_application_fees(institution, *, today=None):
    today = today or timezone.localdate()
    checked_on, keys = reviewed_fees()
    fees = list(institution.application_fees.all())
    if any(fee.status == 'conflict' for fee in fees):
        return []
    return [
        fee for fee in fees
        if fee.status == 'current'
        and fee.checked_on == checked_on <= today and current_intake(fee.intake, today)
        and fee_key(institution.name, fee.intake, fee.applicant_category, fee.amount,
                    fee.currency, fee.source_url, fee.application_url, fee.notes) in keys
    ]
