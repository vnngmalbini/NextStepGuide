"""Dropout early-warning assessment service.

Every assessment has exactly one status:

  MODEL_PREDICTION       An approved, internally evaluated model for the
                         education level produced a calibrated estimate of
                         confirmed withdrawal within its prediction horizon,
                         and a category from its evaluated follow-up threshold.
  PRELIMINARY_HEURISTIC  No model is approved for the level, so NextStepGuide lists
                         warning signs from fixed rules. There is no score,
                         probability, or risk category.
  UNAVAILABLE            An approved model exists but cannot be loaded
                         safely, or no model is approved and the checklist
                         is disabled. Nothing is substituted.

Indicators from a model are statistical associations, not causes, and
checklist warning signs are not model explanations; the response labels
each kind explicitly. All outputs are decision support for trained
counsellors, never grounds for exclusion or sanction.
"""

import logging
import re

import numpy as np
from django.conf import settings
from django.utils import timezone

from .ml import registry
from .ml.training import to_matrix

logger = logging.getLogger(__name__)

MODEL_PREDICTION = 'MODEL_PREDICTION'
PRELIMINARY_HEURISTIC = 'PRELIMINARY_HEURISTIC'
UNAVAILABLE = 'UNAVAILABLE'

HEURISTIC_VERSION = 'warning-sign-checklist-v2'

FIELD_LABELS = {
    'age': 'Age', 'class_level': 'Class or level', 'programme': 'Programme',
    'attendance_rate': 'Attendance rate', 'average_score': 'Average academic score',
    'previous_academic_performance': 'Previous academic performance', 'days_absent': 'Days absent',
    'assignment_completion': 'Assignment completion', 'failed_subjects': 'Failed subjects',
    'failed_courses': 'Failed courses', 'repeated_courses': 'Repeated courses',
    'repeated_class': 'Repeated a class', 'parent_guardian_support': 'Parent or guardian support',
    'financial_difficulty': 'Financial difficulty', 'fee_difficulty': 'Fee difficulty',
    'distance_transport_difficulty': 'Distance or transport difficulty',
    'transport_difficulty': 'Transport difficulty', 'accommodation_difficulty': 'Accommodation difficulty',
    'school_engagement': 'School engagement', 'study_hours': 'Study hours per week',
    'internet_access': 'Internet access', 'device_access': 'Device access',
    'disciplinary_incidents': 'Disciplinary incidents',
    'intention_to_continue_education': 'Intention to continue education',
    'cwa_cgpa': 'Current CWA or CGPA', 'previous_semester_cwa_cgpa': 'Previous semester CWA or CGPA',
    'academic_probation': 'Academic probation', 'employment_status': 'Employment status',
    'working_hours_per_week': 'Working hours per week',
}

DECISION_SUPPORT_NOTE = (
    'Decision support for a trained counsellor. Use it to offer support, never to exclude, suspend, '
    'penalise or deny opportunities to a student.'
)

HEURISTIC_LIMITATIONS = [
    'No validated model is approved for this education level, so this is a preliminary checklist.',
    'Warning signs come from fixed rules written by the NextStepGuide team. They have not been validated '
    'against real student outcomes and are not a probability or prediction of dropout.',
    'Absence of warning signs does not mean a student is not at risk.',
    DECISION_SUPPORT_NOTE,
]


def _low_grades(level, data):
    if level == 'TERTIARY':
        value = data.get('cwa_cgpa')
        if value is None:
            return False
        # A value of 5 or less is read as a CGPA; above that as a CWA (0-100).
        return value < 2.0 if value <= 5 else value < 50
    value = data.get('average_score')
    return value is not None and value < 50


def observed_circumstances(level, data):
    """Circumstances recorded for this student that commonly call for
    support. These are fixed rules, used for the checklist and to tailor
    recommendations, not model outputs."""
    signs = []

    def add(key, label):
        signs.append({'key': key, 'label': label, 'kind': 'warning_sign'})

    attendance = data.get('attendance_rate')
    if (attendance is not None and attendance < 80) or (data.get('days_absent') or 0) >= 10:
        add('attendance', 'Attendance concerns (below 80% or 10+ days absent)')
    if _low_grades(level, data):
        add('performance', 'Low academic performance')
    failed = (data.get('failed_subjects') or 0) + (data.get('failed_courses') or 0)
    if failed >= 2 or (data.get('repeated_courses') or 0) >= 1 or data.get('repeated_class'):
        add('progression', 'Failed or repeated subjects, courses or classes')
    if data.get('academic_probation'):
        add('probation', 'On academic probation')
    if data.get('financial_difficulty') or data.get('fee_difficulty'):
        add('finance', 'Financial or fee difficulty')
    if data.get('accommodation_difficulty') or data.get('distance_transport_difficulty') \
            or data.get('transport_difficulty'):
        add('access', 'Accommodation, distance or transport difficulty')
    if data.get('school_engagement') == 'Low':
        add('engagement', 'Low engagement with school')
    if data.get('parent_guardian_support') in ('Low', 'None'):
        add('family', 'Limited parent or guardian support')
    if data.get('intention_to_continue_education') in ('No', 'Unsure'):
        add('intention', 'Unsure about or not planning to continue education')
    if data.get('employment_status') == 'Full-time' or (data.get('working_hours_per_week') or 0) >= 20:
        add('work', 'Substantial work commitments alongside study')
    if data.get('internet_access') is False or data.get('device_access') is False:
        add('connectivity', 'Limited internet or device access')
    return signs


_RECOMMENDATIONS = {
    'attendance': 'Agree an attendance follow-up plan and check in regularly.',
    'performance': 'Arrange academic tutoring or targeted learning support.',
    'progression': 'Review the subjects or courses causing difficulty and plan learning support.',
    'probation': 'Refer to an academic advisor about the probation requirements.',
    'finance': 'Assess eligibility for financial support (bursaries, fee arrangements, scholarships, '
               'NextStepGuide form sponsorship).',
    'access': 'Explore help with accommodation or transport.',
    'engagement': 'Offer counselling focused on goals, motivation and belonging at school.',
    'family': 'Engage the family or guardian where appropriate and safe for the student.',
    'intention': 'Discuss the student\'s plans and the study pathways open to them.',
    'work': 'Discuss study arrangements that fit around work commitments.',
    'connectivity': 'Check access to learning devices or internet support.',
}


def recommendations_for(signs):
    recommendations = ['Hold a supportive, non-judgemental conversation with the student about how things are going.']
    recommendations += [_RECOMMENDATIONS[s['key']] for s in signs if s['key'] in _RECOMMENDATIONS]
    if len(signs) >= 3:
        recommendations.append('Consider referral to other student support services available at the school.')
    return list(dict.fromkeys(recommendations))


def _feature_index(name):
    match = re.search(r'x(\d+)', name)
    return int(match.group(1)) if match else None


def model_associations(model, X, top_n=3):
    """For a logistic regression model, the indicators whose recorded values
    pushed this estimate up the most (coefficient x transformed value).
    Returns None for models without a faithful per-student attribution."""
    pipeline = model.base
    estimator = pipeline.named_steps.get('model')
    if not hasattr(estimator, 'coef_'):
        return None
    preprocess = pipeline.named_steps['preprocess']
    transformed = np.asarray(preprocess.transform(X), dtype=float)[0]
    contributions = transformed * estimator.coef_[0]
    by_feature = {}
    for name, value in zip(preprocess.get_feature_names_out(), contributions):
        index = _feature_index(name)
        if index is not None:
            by_feature[index] = by_feature.get(index, 0.0) + float(value)
    ranked = sorted(((v, i) for i, v in by_feature.items() if v > 0), reverse=True)[:top_n]
    return [
        {
            'key': model.feature_names[i],
            'label': FIELD_LABELS.get(model.feature_names[i], model.feature_names[i]),
            'kind': 'model_association',
        }
        for _, i in ranked
    ]


def model_summary(metadata, approval):
    evaluation = metadata.get('evaluation', {})
    at_threshold = evaluation.get('at_threshold', {})
    return {
        'model_id': metadata['model_id'],
        'model_type': metadata['model_type'],
        'education_level': metadata['education_level'],
        'dataset_version': metadata['dataset'].get('version'),
        'trained_at': metadata['trained_at'],
        'prediction_horizon_days': metadata['prediction_horizon_days'],
        'validation_status': 'approved_internal_validation',
        'validation_description': (
            'Evaluated on held-out records from the training dataset and approved for use by '
            f'{approval.approved_by_name} on {approval.approved_at:%Y-%m-%d}. Not externally validated.'
        ),
        'metrics': {
            'roc_auc': evaluation.get('roc_auc'),
            'pr_auc': evaluation.get('pr_auc'),
            'brier_score': evaluation.get('brier_score'),
            'recall_at_threshold': at_threshold.get('recall'),
            'precision_at_threshold': at_threshold.get('precision'),
            'test_records': metadata.get('split', {}).get('test_records'),
            'confidence_intervals_95': evaluation.get('confidence_intervals_95', {}),
        },
        'threshold': metadata['threshold_policy'].get('threshold'),
        'target_recall': metadata['threshold_policy'].get('target_recall'),
        'limitations': metadata['limitations'],
    }


def _base_result(level, status, now):
    return {
        'assessment_status': status,
        'education_level': level,
        'assessed_at': now.isoformat(),
        'prediction_horizon_days': None,
        'risk_probability': None,
        'risk_category': None,
        'contributing_indicators': [],
        'observed_circumstances': [],
        'recommendations': [],
        'limitations': [],
        'model': None,
        'model_version': '',
        'status_message': '',
    }


def assess(level, data):
    """Assess one student's validated, normalised indicators."""
    now = timezone.now()
    signs = observed_circumstances(level, data)

    try:
        model, metadata, approval = registry.load_approved_model(level)
    except registry.NoApprovedModel:
        model = None
    except registry.ModelLoadError as exc:
        # Log the reason (no student data) for administrators; do not fall
        # back to the checklist and present it in the model's place.
        logger.error('Approved dropout model for %s could not be loaded: %s', level, exc)
        result = _base_result(level, UNAVAILABLE, now)
        result['status_message'] = (
            'The approved model for this education level could not be loaded safely, so no assessment was '
            'produced. An administrator has been alerted in the server logs; please try again later.'
        )
        return result

    if model is not None:
        features = model.feature_names
        X = to_matrix([data], features, model.feature_types)
        probability = float(model.predict_proba(X)[0, 1])
        threshold = float(metadata['threshold_policy']['threshold'])
        horizon = metadata['prediction_horizon_days']
        result = _base_result(level, MODEL_PREDICTION, now)
        associations = model_associations(model, X)
        result.update({
            'prediction_horizon_days': horizon,
            'risk_probability': round(probability, 4),
            'risk_category': 'ELEVATED' if probability >= threshold else 'NOT_ELEVATED',
            'contributing_indicators': associations or [],
            'observed_circumstances': signs,
            'recommendations': recommendations_for(signs),
            'limitations': [
                f'Calibrated estimate of confirmed withdrawal within {horizon} days, based on patterns in '
                'historical records. It is not a certainty and does not explain causes.',
                *metadata['limitations'],
                *([] if associations is not None else [
                    'This model type does not provide per-student indicator attributions; the circumstances '
                    'listed are recorded facts, not model explanations.',
                ]),
                DECISION_SUPPORT_NOTE,
            ],
            'model': model_summary(metadata, approval),
            'model_version': metadata['model_id'],
            'status_message': (
                'Estimate from an approved model for this education level. Interpret it alongside your '
                'own knowledge of the student.'
            ),
        })
        return result

    if not settings.DROPOUT_HEURISTIC_ENABLED:
        result = _base_result(level, UNAVAILABLE, now)
        result['status_message'] = (
            'No validated model is approved for this education level yet, so NextStepGuide cannot produce a '
            'dropout risk assessment.'
        )
        return result

    result = _base_result(level, PRELIMINARY_HEURISTIC, now)
    result.update({
        'observed_circumstances': signs,
        'recommendations': recommendations_for(signs),
        'limitations': HEURISTIC_LIMITATIONS,
        'model_version': HEURISTIC_VERSION,
        'status_message': (
            'Preliminary checklist, not a machine learning prediction. No validated model is approved for '
            'this education level yet.'
        ),
    })
    return result
