"""Validation and outcome labelling for approved historical training data.

Each CSV row is one *snapshot* of a student: the indicators a counsellor
could have recorded on `snapshot_date`, plus what actually happened
afterwards. The binary training label is derived here, never supplied
directly, from the recorded outcome and a prediction horizon that is
fixed before training:

    positive (1): confirmed withdrawal within `horizon_days` of the snapshot
    negative (0): still enrolled, or completed the stage, through the horizon

Rows whose outcome within the horizon is ambiguous (a transfer, a
temporary interruption under the default policy) or unobserved (follow-up
ended before the horizon) are excluded and counted, not guessed.

Nothing in this module generates, imputes, or alters outcome records.
"""

import csv
import re
from collections import Counter, defaultdict
from dataclasses import dataclass, field
from datetime import date, timedelta
from pathlib import Path

from ..dropout_schema import EDUCATION_LEVELS, LEVEL_FIELDS, is_missing, normalize_record

OUTCOMES = (
    'WITHDREW',                # confirmed withdrawal from education
    'TEMPORARY_INTERRUPTION',  # left for a period, expected or known to return
    'TRANSFERRED',             # moved to another institution (not a dropout)
    'COMPLETED_STAGE',         # completed the education stage (not a dropout)
    'CONTINUED_ENROLMENT',     # still enrolled at the end of follow-up
)
OUTCOMES_REQUIRING_DATE = {'WITHDREW', 'TEMPORARY_INTERRUPTION', 'TRANSFERRED', 'COMPLETED_STAGE'}
INTERRUPTION_POLICIES = ('exclude', 'positive', 'negative')

REQUIRED_COLUMNS = (
    'record_id', 'student_key', 'education_level', 'snapshot_date',
    'outcome', 'outcome_date', 'follow_up_end_date',
)

# Columns that may be supplied *only* to audit performance across groups.
# They are never used as model features.
AUDIT_COLUMNS = ('region', 'gender', 'school_type', 'location_type')

# Direct identifiers must not appear in a training file at all; students are
# linked across snapshots by the pseudonymous `student_key` only.
DIRECT_IDENTIFIER_COLUMNS = {
    'name', 'full_name', 'first_name', 'last_name', 'surname', 'email', 'phone', 'phone_number',
    'student_id', 'index_number', 'ghana_card', 'national_id', 'address', 'date_of_birth',
}

# Column names that suggest information recorded *because of* the outcome.
_LEAKAGE_NAME_PATTERN = re.compile(r'dropout|withdr|at_risk|exit|left_school|reason|risk_level|risk_score')

MAX_MISSING_FRACTION = 0.6
MAX_LISTED_ERRORS = 50


class DatasetError(Exception):
    """The dataset cannot be used for training. `problems` lists why."""

    def __init__(self, problems):
        self.problems = list(problems)
        super().__init__('; '.join(self.problems[:5]))


@dataclass
class Example:
    record_id: str
    student_key: str
    snapshot_date: date
    label: int
    features: dict
    audit: dict


@dataclass
class LevelData:
    level: str
    examples: list = field(default_factory=list)
    excluded: Counter = field(default_factory=Counter)
    missing_fraction: dict = field(default_factory=dict)
    usable_features: list = field(default_factory=list)
    dropped_features: dict = field(default_factory=dict)

    @property
    def n_students(self):
        return len({e.student_key for e in self.examples})

    @property
    def n_positive(self):
        return sum(e.label for e in self.examples)

    @property
    def n_positive_students(self):
        return len({e.student_key for e in self.examples if e.label == 1})

    def summary(self):
        n = len(self.examples)
        return {
            'records': n,
            'students': self.n_students,
            'positive_records': self.n_positive,
            'negative_records': n - self.n_positive,
            'positive_students': self.n_positive_students,
            'positive_rate': round(self.n_positive / n, 4) if n else None,
            'excluded_records': dict(self.excluded),
            'usable_features': self.usable_features,
            'dropped_features': self.dropped_features,
            'missing_fraction': {k: round(v, 4) for k, v in self.missing_fraction.items()},
        }


@dataclass
class DatasetReport:
    horizon_days: int
    interruption_policy: str
    levels: dict
    warnings: list
    ignored_columns: list
    audit_columns: list
    row_count: int


def _parse_date(raw, column, row_number, problems, today):
    if is_missing(raw):
        return None
    try:
        value = date.fromisoformat(str(raw).strip())
    except ValueError:
        problems.append(f'Row {row_number}: {column} must be a date in YYYY-MM-DD format.')
        return None
    if value > today:
        problems.append(f'Row {row_number}: {column} is in the future.')
    return value


def load_csv(path):
    path = Path(path)
    if not path.exists():
        raise DatasetError([f'Dataset not found: {path}. Provide an approved, labelled CSV (see DROPOUT_MODEL.md).'])
    with path.open(newline='', encoding='utf-8-sig') as source:
        reader = csv.DictReader(source)
        header = [h.strip() for h in (reader.fieldnames or [])]
        rows = [{(k or '').strip(): v for k, v in row.items()} for row in reader]
    return header, rows


def label_for(outcome, snapshot, outcome_date, follow_up_end, horizon_days, interruption_policy):
    """Return (label, exclusion_reason). Exactly one of the two is None."""
    horizon_end = snapshot + timedelta(days=horizon_days)
    within = outcome_date is not None and outcome_date <= horizon_end
    if outcome == 'WITHDREW':
        return (1, None) if within else (0, None)
    if outcome == 'TEMPORARY_INTERRUPTION':
        if not within:
            return 0, None
        if interruption_policy == 'positive':
            return 1, None
        if interruption_policy == 'negative':
            return 0, None
        return None, 'temporary_interruption_within_horizon'
    if outcome == 'TRANSFERRED':
        return (None, 'transferred_within_horizon') if within else (0, None)
    if outcome == 'COMPLETED_STAGE':
        return 0, None
    # CONTINUED_ENROLMENT: only a negative if enrolment was observed through
    # the whole horizon; otherwise the outcome is unknown (censored).
    if follow_up_end is not None and follow_up_end >= horizon_end:
        return 0, None
    return None, 'follow_up_shorter_than_horizon'


def validate_dataset(header, rows, horizon_days, interruption_policy='exclude', today=None):
    """Validate every row and build labelled examples per education level.

    Raises DatasetError if any row is invalid, training data is corrected
    at the source, never silently repaired or dropped here.
    """
    today = today or date.today()
    problems = []
    warnings = []

    if horizon_days is None or horizon_days <= 0:
        raise DatasetError(['A positive prediction horizon (in days) must be defined before training.'])
    if interruption_policy not in INTERRUPTION_POLICIES:
        raise DatasetError([f'interruption policy must be one of {", ".join(INTERRUPTION_POLICIES)}.'])
    if not rows:
        raise DatasetError(['The dataset has no records.'])

    missing_columns = [c for c in REQUIRED_COLUMNS if c not in header]
    if missing_columns:
        raise DatasetError([f'Missing required column(s): {", ".join(missing_columns)}.'])
    identifiers = sorted(DIRECT_IDENTIFIER_COLUMNS.intersection(h.lower() for h in header))
    if identifiers:
        raise DatasetError([
            f'Remove direct identifier column(s) {", ".join(identifiers)}; link snapshots with the '
            'pseudonymous student_key only.'
        ])

    all_features = {f for fields in LEVEL_FIELDS.values() for f in fields}
    audit_columns = [c for c in AUDIT_COLUMNS if c in header]
    ignored = [c for c in header if c not in REQUIRED_COLUMNS and c not in all_features and c not in audit_columns]
    leakage_named = [c for c in ignored if _LEAKAGE_NAME_PATTERN.search(c.lower())]
    if leakage_named:
        warnings.append(
            f'Column(s) {", ".join(leakage_named)} look like outcome information and are excluded from training.'
        )
    other_ignored = [c for c in ignored if c not in leakage_named]
    if other_ignored:
        warnings.append(f'Column(s) {", ".join(other_ignored)} are not recognised indicators and are ignored.')

    levels = {level: LevelData(level) for level in EDUCATION_LEVELS}
    seen_record_ids = set()
    seen_snapshots = set()
    student_levels = defaultdict(set)

    for index, row in enumerate(rows, start=2):  # row 1 is the header
        row_problems = []
        record_id = (row.get('record_id') or '').strip()
        student_key = (row.get('student_key') or '').strip()
        level = (row.get('education_level') or '').strip().upper()
        outcome = (row.get('outcome') or '').strip().upper()

        if not record_id:
            row_problems.append(f'Row {index}: record_id is required.')
        elif record_id in seen_record_ids:
            row_problems.append(f'Row {index}: duplicate record_id {record_id}.')
        seen_record_ids.add(record_id)
        if not student_key:
            row_problems.append(f'Row {index}: student_key is required.')
        elif '@' in student_key or ' ' in student_key:
            row_problems.append(f'Row {index}: student_key must be a pseudonymous code, not a name or email.')
        if level not in EDUCATION_LEVELS:
            row_problems.append(f'Row {index}: education_level must be one of {", ".join(EDUCATION_LEVELS)}.')
        if outcome not in OUTCOMES:
            row_problems.append(f'Row {index}: outcome must be one of {", ".join(OUTCOMES)}.')

        snapshot = _parse_date(row.get('snapshot_date'), 'snapshot_date', index, row_problems, today)
        if snapshot is None and not any('snapshot_date' in p for p in row_problems):
            row_problems.append(f'Row {index}: snapshot_date is required.')
        outcome_date = _parse_date(row.get('outcome_date'), 'outcome_date', index, row_problems, today)
        follow_up_end = _parse_date(row.get('follow_up_end_date'), 'follow_up_end_date', index, row_problems, today)
        if outcome in OUTCOMES_REQUIRING_DATE and outcome_date is None and not is_missing(outcome) \
                and not any('outcome_date' in p for p in row_problems):
            row_problems.append(f'Row {index}: outcome_date is required when outcome is {outcome}.')
        if outcome == 'CONTINUED_ENROLMENT' and follow_up_end is None \
                and not any('follow_up_end_date' in p for p in row_problems):
            row_problems.append(f'Row {index}: follow_up_end_date is required for CONTINUED_ENROLMENT.')
        if snapshot and outcome_date and outcome_date < snapshot:
            row_problems.append(f'Row {index}: outcome_date is before snapshot_date (outcome already known).')
        if snapshot and follow_up_end and follow_up_end < snapshot:
            row_problems.append(f'Row {index}: follow_up_end_date is before snapshot_date.')

        if level in EDUCATION_LEVELS:
            raw_features = {f: row.get(f) for f in LEVEL_FIELDS[level]}
            features, feature_errors = normalize_record(level, raw_features, require_all=False)
            row_problems.extend(f'Row {index}: {e}' for e in feature_errors)
            if snapshot and student_key:
                key = (student_key, level, snapshot)
                if key in seen_snapshots:
                    row_problems.append(
                        f'Row {index}: duplicate snapshot for the same student, level and snapshot_date.'
                    )
                seen_snapshots.add(key)
                student_levels[student_key].add(level)

        if row_problems:
            problems.extend(row_problems)
            continue

        label, reason = label_for(outcome, snapshot, outcome_date, follow_up_end, horizon_days, interruption_policy)
        if label is None:
            levels[level].excluded[reason] += 1
            continue
        audit = {c: (row.get(c) or '').strip() or None for c in audit_columns}
        levels[level].examples.append(Example(record_id, student_key, snapshot, label, features, audit))

    if problems:
        listed = problems[:MAX_LISTED_ERRORS]
        if len(problems) > MAX_LISTED_ERRORS:
            listed.append(f'... and {len(problems) - MAX_LISTED_ERRORS} more problem(s).')
        raise DatasetError(listed)

    multi_level = sum(1 for lv in student_levels.values() if len(lv) > 1)
    if multi_level:
        warnings.append(
            f'{multi_level} student(s) appear at more than one education level; models are trained per level.'
        )

    for data in levels.values():
        n = len(data.examples)
        for feature in LEVEL_FIELDS[data.level]:
            missing = sum(1 for e in data.examples if e.features.get(feature) is None)
            data.missing_fraction[feature] = missing / n if n else 1.0
            if n and data.missing_fraction[feature] > MAX_MISSING_FRACTION:
                data.dropped_features[feature] = f'{data.missing_fraction[feature]:.0%} missing'
            elif n:
                data.usable_features.append(feature)

    return DatasetReport(
        horizon_days=horizon_days,
        interruption_policy=interruption_policy,
        levels=levels,
        warnings=warnings,
        ignored_columns=ignored,
        audit_columns=audit_columns,
        row_count=len(rows),
    )
