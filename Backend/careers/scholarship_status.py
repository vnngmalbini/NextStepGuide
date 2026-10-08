"""
Date-driven scholarship status, shared by the API serializer, the admin,
and the deadline-alert command. Mirrors Frontend/src/utils/scholarships.js
(keep the two in step): status is always derived from the official dates on
read, never stored, so a listing can't stay "open" after its deadline.
"""

from datetime import date

from django.utils import timezone

CLOSING_SOON_DAYS = 14

OPEN = 'open'
CLOSING_SOON = 'closing_soon'
UPCOMING = 'upcoming'
CLOSED = 'closed'
UNKNOWN = 'unknown'  # no published deadline and not a rolling programme


def _parse(value):
    if isinstance(value, date):
        return value
    try:
        return date.fromisoformat(str(value))
    except (TypeError, ValueError):
        return None


def next_deadline(scholarship, today=None):
    """The next deadline still ahead (or today). For multi-round
    scholarships that's the earliest upcoming round; once every round has
    passed it's the last round, so the listing reads as closed."""
    today = today or timezone.localdate()
    round_dates = sorted(
        d for d in (_parse(r.get('date')) for r in (scholarship.deadline_rounds or []) if isinstance(r, dict)) if d
    )
    if round_dates:
        upcoming = [d for d in round_dates if d >= today]
        return upcoming[0] if upcoming else round_dates[-1]
    return scholarship.deadline


def days_remaining(scholarship, today=None):
    today = today or timezone.localdate()
    deadline = next_deadline(scholarship, today)
    return (deadline - today).days if deadline else None


def compute_status(scholarship, today=None):
    today = today or timezone.localdate()
    if scholarship.status_override == 'closed':
        return CLOSED
    if scholarship.opening_date and scholarship.opening_date > today:
        return UPCOMING
    deadline = next_deadline(scholarship, today)
    if deadline:
        remaining = (deadline - today).days
        if remaining < 0:
            return CLOSED
        return CLOSING_SOON if remaining <= CLOSING_SOON_DAYS else OPEN
    return OPEN if scholarship.is_rolling else UNKNOWN
