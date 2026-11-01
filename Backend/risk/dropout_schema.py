"""Field schema shared by API validation, training-data validation, and docs.

`LEVEL_FIELDS` lists the indicators a counsellor records for each education
level (the API contract). `FIELD_SPECS` defines what a valid value looks like
for each indicator, so the assessment API and the training pipeline accept
and normalise values identically, a model must never see a value at
prediction time that its training data could not have contained.
"""

LEVEL_FIELDS = {
    'BASIC': {
        'age': 'number', 'class_level': 'text', 'attendance_rate': 'number', 'average_score': 'number',
        'previous_academic_performance': 'number', 'days_absent': 'number', 'assignment_completion': 'number',
        'parent_guardian_support': 'choice', 'financial_difficulty': 'boolean',
        'distance_transport_difficulty': 'boolean', 'school_engagement': 'choice',
        'repeated_class': 'boolean', 'disciplinary_incidents': 'number',
    },
    'JHS': {
        'age': 'number', 'class_level': 'text', 'attendance_rate': 'number', 'average_score': 'number',
        'previous_academic_performance': 'number', 'failed_subjects': 'number', 'days_absent': 'number',
        'assignment_completion': 'number', 'repeated_class': 'boolean', 'parent_guardian_support': 'choice',
        'financial_difficulty': 'boolean', 'fee_difficulty': 'boolean', 'school_engagement': 'choice',
        'study_hours': 'number', 'distance_transport_difficulty': 'boolean',
        'disciplinary_incidents': 'number', 'intention_to_continue_education': 'choice',
    },
    'SHS': {
        'age': 'number', 'class_level': 'text', 'programme': 'text', 'attendance_rate': 'number',
        'average_score': 'number', 'previous_academic_performance': 'number', 'failed_subjects': 'number',
        'assignment_completion': 'number', 'repeated_class': 'boolean', 'parent_guardian_support': 'choice',
        'financial_difficulty': 'boolean', 'fee_difficulty': 'boolean', 'school_engagement': 'choice',
        'study_hours': 'number', 'internet_access': 'boolean', 'device_access': 'boolean',
        'accommodation_difficulty': 'boolean', 'transport_difficulty': 'boolean',
        'disciplinary_incidents': 'number', 'intention_to_continue_education': 'choice',
    },
    'TERTIARY': {
        'age': 'number', 'class_level': 'text', 'programme': 'text', 'cwa_cgpa': 'number',
        'previous_semester_cwa_cgpa': 'number', 'attendance_rate': 'number', 'failed_courses': 'number',
        'repeated_courses': 'number', 'assignment_completion': 'number', 'academic_probation': 'boolean',
        'fee_difficulty': 'boolean', 'financial_difficulty': 'boolean', 'accommodation_difficulty': 'boolean',
        'employment_status': 'choice', 'working_hours_per_week': 'number', 'study_hours': 'number',
        'internet_access': 'boolean', 'device_access': 'boolean', 'school_engagement': 'choice',
        'intention_to_continue_education': 'choice',
    },
}

EDUCATION_LEVELS = tuple(LEVEL_FIELDS)

# Valid values per indicator. Numbers: inclusive (min, max). Choices: the
# exact options the counsellor form offers. Text: maximum length.
FIELD_SPECS = {
    'age': {'min': 3, 'max': 70},
    'attendance_rate': {'min': 0, 'max': 100},
    'average_score': {'min': 0, 'max': 100},
    'previous_academic_performance': {'min': 0, 'max': 100},
    'days_absent': {'min': 0, 'max': 366},
    'assignment_completion': {'min': 0, 'max': 100},
    'failed_subjects': {'min': 0, 'max': 30},
    'failed_courses': {'min': 0, 'max': 80},
    'repeated_courses': {'min': 0, 'max': 80},
    'study_hours': {'min': 0, 'max': 100},
    'working_hours_per_week': {'min': 0, 'max': 100},
    'disciplinary_incidents': {'min': 0, 'max': 200},
    # Institutions report either a CWA (0-100) or a CGPA (0-5); see
    # DROPOUT_MODEL.md, a training dataset must use one scale per programme.
    'cwa_cgpa': {'min': 0, 'max': 100},
    'previous_semester_cwa_cgpa': {'min': 0, 'max': 100},
    'parent_guardian_support': {'choices': ('High', 'Medium', 'Low', 'None')},
    'school_engagement': {'choices': ('High', 'Medium', 'Low')},
    'intention_to_continue_education': {'choices': ('Yes', 'Unsure', 'No')},
    'employment_status': {'choices': ('Not employed', 'Part-time', 'Full-time')},
    'class_level': {'max_length': 50},
    'programme': {'max_length': 100},
}

_TRUE_VALUES = {'true', 'yes', 'y', '1'}
_FALSE_VALUES = {'false', 'no', 'n', '0'}


def normalize_value(field, field_type, raw):
    """Return (value, error). `None` raw values are reported by the caller."""
    spec = FIELD_SPECS.get(field, {})
    if field_type == 'number':
        if isinstance(raw, bool):
            return None, f'{field} must be a number.'
        try:
            value = float(raw)
        except (TypeError, ValueError):
            return None, f'{field} must be a number.'
        if value != value or value in (float('inf'), float('-inf')):
            return None, f'{field} must be a finite number.'
        if 'min' in spec and not spec['min'] <= value <= spec['max']:
            return None, f'{field} must be between {spec["min"]} and {spec["max"]}.'
        return value, None
    if field_type == 'boolean':
        if isinstance(raw, bool):
            return raw, None
        text = str(raw).strip().lower()
        if text in _TRUE_VALUES:
            return True, None
        if text in _FALSE_VALUES:
            return False, None
        return None, f'{field} must be yes/true or no/false.'
    if field_type == 'choice':
        choices = spec.get('choices', ())
        text = str(raw).strip()
        for choice in choices:
            if text.lower() == choice.lower():
                return choice, None
        return None, f'{field} must be one of: {", ".join(choices)}.'
    text = str(raw).strip()
    if len(text) > spec.get('max_length', 100):
        return None, f'{field} must be at most {spec.get("max_length", 100)} characters.'
    return text, None


def is_missing(raw):
    return raw is None or (isinstance(raw, str) and raw.strip() == '')


def normalize_record(level, data, require_all=True):
    """Validate and normalise one record of indicators for `level`.

    Returns (clean_data, errors). With require_all=False (training data),
    missing values are kept as None for the pipeline to impute.
    """
    fields = LEVEL_FIELDS[level]
    errors = []
    unknown = sorted(set(data) - set(fields))
    if unknown:
        errors.append(f'Fields not supported for {level}: {", ".join(unknown)}.')
    clean = {}
    for field, field_type in fields.items():
        raw = data.get(field)
        if is_missing(raw):
            if require_all:
                errors.append(f'{field} is required for {level}.')
            clean[field] = None
            continue
        value, error = normalize_value(field, field_type, raw)
        if error:
            errors.append(error)
        clean[field] = value
    return clean, errors
