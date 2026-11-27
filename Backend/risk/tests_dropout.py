"""Tests for the dropout early-warning pipeline, registry, service and API.

The training tests need labelled rows to exercise the code. `fixture_rows`
generates them from a fixed random seed inside a temporary directory. They
are TEST FIXTURES ONLY: they never touch settings' real model directory,
and nothing about them says anything about real-world predictive accuracy.
"""

import csv
import json
import random
import shutil
import tempfile
from datetime import date, timedelta
from io import StringIO
from pathlib import Path

from django.apps import apps as django_apps
from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import SimpleTestCase, TestCase, override_settings
from django.urls import reverse
from rest_framework.test import APITestCase

from accounts.models import CounselorProfile, YouthProfile

from . import dropout_model
from .dropout_schema import LEVEL_FIELDS, normalize_record
from .ml import registry
from .ml.dataset import REQUIRED_COLUMNS, DatasetError, label_for, validate_dataset
from .ml.training import TrainingConfig, TrainingError, split_examples, to_matrix, train_level
from .models import DropoutModelApproval, DropoutRiskAssessment

User = get_user_model()
TODAY = date(2026, 10, 1)
HORIZON = 180

SHS_VALID = {
    'age': 17, 'class_level': 'SHS 2', 'programme': 'General Science', 'attendance_rate': 62,
    'average_score': 44, 'previous_academic_performance': 55, 'failed_subjects': 3,
    'assignment_completion': 50, 'repeated_class': False, 'parent_guardian_support': 'Low',
    'financial_difficulty': True, 'fee_difficulty': True, 'school_engagement': 'Low', 'study_hours': 5,
    'internet_access': True, 'device_access': False, 'accommodation_difficulty': False,
    'transport_difficulty': True, 'disciplinary_incidents': 0, 'intention_to_continue_education': 'Unsure',
}


def fixture_rows(n_students=400, seed=0, repeat_fraction=0.3):
    """Deterministic SHS test rows. Withdrawal is made more likely by low
    attendance and fee difficulty so a model has a signal to learn."""
    rng = random.Random(seed)
    rows = []
    record = 0
    for s in range(n_students):
        key = f'S{s:05d}'
        risk = rng.random()
        snapshots = 2 if rng.random() < repeat_fraction else 1
        for k in range(snapshots):
            record += 1
            snap = date(2023, 1, 10) + timedelta(days=rng.randint(0, 600) + 250 * k)
            fee = rng.random() < 0.15 + 0.5 * risk
            attendance = max(0.0, min(100.0, rng.gauss(90 - 35 * risk, 7)))
            withdrew = rng.random() < 0.04 + 0.55 * risk * (1.0 if fee else 0.5)
            row = {
                'record_id': f'R{record:06d}', 'student_key': key, 'education_level': 'SHS',
                'snapshot_date': snap.isoformat(),
                'outcome': 'WITHDREW' if withdrew else 'CONTINUED_ENROLMENT',
                'outcome_date': (snap + timedelta(days=rng.randint(5, 170))).isoformat() if withdrew else '',
                'follow_up_end_date': '' if withdrew else (snap + timedelta(days=400)).isoformat(),
                'age': rng.randint(15, 20), 'class_level': rng.choice(['SHS 1', 'SHS 2', 'SHS 3']),
                'programme': rng.choice(['General Science', 'General Arts', 'Business']),
                'attendance_rate': round(attendance, 1),
                'average_score': round(max(0.0, min(100.0, rng.gauss(65 - 15 * risk, 10))), 1),
                'previous_academic_performance': round(rng.uniform(40, 90), 1),
                'failed_subjects': rng.randint(0, 4), 'assignment_completion': round(rng.uniform(30, 100), 1),
                'repeated_class': rng.choice(['yes', 'no']),
                'parent_guardian_support': rng.choice(['High', 'Medium', 'Low', 'None']),
                'financial_difficulty': 'yes' if rng.random() < 0.3 + 0.3 * risk else 'no',
                'fee_difficulty': 'yes' if fee else 'no', 'school_engagement': rng.choice(['High', 'Medium', 'Low']),
                'study_hours': rng.randint(0, 30), 'internet_access': rng.choice(['yes', 'no']),
                'device_access': rng.choice(['yes', 'no']), 'accommodation_difficulty': rng.choice(['yes', 'no']),
                'transport_difficulty': rng.choice(['yes', 'no']), 'disciplinary_incidents': rng.randint(0, 3),
                'intention_to_continue_education': rng.choice(['Yes', 'Unsure', 'No']),
                'region': rng.choice(['Northern', 'Ashanti']),
            }
            rows.append({k: str(v) for k, v in row.items()})
    return rows


def header_for(rows):
    return list(rows[0].keys())


def write_csv(path, rows, header=None):
    header = header or header_for(rows)
    with open(path, 'w', newline='', encoding='utf-8') as handle:
        writer = csv.DictWriter(handle, fieldnames=header)
        writer.writeheader()
        writer.writerows(rows)


def config(**overrides):
    defaults = dict(horizon_days=HORIZON, target_recall=0.8, dataset_version='test-fixture',
                    bootstrap_samples=20, min_students=100, min_positive_students=20,
                    min_negative_students=20, min_test_positives=5)
    defaults.update(overrides)
    return TrainingConfig(**defaults)


def validated(rows, **kwargs):
    return validate_dataset(header_for(rows), rows, HORIZON, today=TODAY, **kwargs)


# --- dataset validation -----------------------------------------------------------

class DatasetValidationTests(SimpleTestCase):
    def setUp(self):
        self.rows = fixture_rows(n_students=30)

    def assertProblem(self, rows, fragment, header=None):
        with self.assertRaises(DatasetError) as ctx:
            validate_dataset(header or header_for(rows), rows, HORIZON, today=TODAY)
        self.assertTrue(any(fragment in p for p in ctx.exception.problems), ctx.exception.problems)

    def test_valid_rows_produce_labelled_examples(self):
        report = validated(self.rows)
        shs = report.levels['SHS']
        self.assertEqual(len(shs.examples), len(self.rows))
        self.assertEqual(report.levels['JHS'].examples, [])

    def test_missing_required_column(self):
        header = [c for c in header_for(self.rows) if c != 'outcome']
        self.assertProblem(self.rows, 'Missing required column', header=header)

    def test_direct_identifiers_are_rejected(self):
        for row in self.rows:
            row['full_name'] = 'Somebody'
        self.assertProblem(self.rows, 'direct identifier')

    def test_student_key_must_be_pseudonymous(self):
        self.rows[0]['student_key'] = 'ama@example.com'
        self.assertProblem(self.rows, 'pseudonymous')

    def test_out_of_range_number(self):
        self.rows[0]['attendance_rate'] = '150'
        self.assertProblem(self.rows, 'attendance_rate must be between')

    def test_non_numeric_value(self):
        self.rows[0]['age'] = 'seventeen'
        self.assertProblem(self.rows, 'age must be a number')

    def test_inconsistent_category(self):
        self.rows[0]['school_engagement'] = 'Very high'
        self.assertProblem(self.rows, 'school_engagement must be one of')

    def test_invalid_outcome_label(self):
        self.rows[0]['outcome'] = 'DROPPED'
        self.assertProblem(self.rows, 'outcome must be one of')

    def test_duplicate_record_id(self):
        self.rows[1]['record_id'] = self.rows[0]['record_id']
        self.assertProblem(self.rows, 'duplicate record_id')

    def test_duplicate_snapshot_for_same_student(self):
        clone = dict(self.rows[0], record_id='R-CLONE')
        self.assertProblem(self.rows + [clone], 'duplicate snapshot')

    def test_outcome_before_snapshot_is_rejected(self):
        row = next(r for r in self.rows if r['outcome'] == 'WITHDREW')
        row['outcome_date'] = (date.fromisoformat(row['snapshot_date']) - timedelta(days=1)).isoformat()
        self.assertProblem(self.rows, 'outcome_date is before snapshot_date')

    def test_future_dates_are_rejected(self):
        self.rows[0]['snapshot_date'] = '2030-01-01'
        self.assertProblem(self.rows, 'in the future')

    def test_withdrawal_requires_outcome_date(self):
        row = next(r for r in self.rows if r['outcome'] == 'WITHDREW')
        row['outcome_date'] = ''
        self.assertProblem(self.rows, 'outcome_date is required')

    def test_empty_dataset_and_bad_horizon(self):
        with self.assertRaises(DatasetError):
            validate_dataset(list(REQUIRED_COLUMNS), [], HORIZON, today=TODAY)
        with self.assertRaises(DatasetError):
            validate_dataset(header_for(self.rows), self.rows, 0, today=TODAY)

    def test_leakage_named_columns_are_excluded_from_features(self):
        for row in self.rows:
            row['dropout_reason'] = 'fees'
        report = validated(self.rows)
        self.assertIn('dropout_reason', report.ignored_columns)
        self.assertTrue(any('outcome information' in w for w in report.warnings))
        self.assertNotIn('dropout_reason', report.levels['SHS'].usable_features)

    def test_missing_values_are_allowed_and_sparse_features_dropped(self):
        for row in self.rows:
            row['study_hours'] = ''
        self.rows[0]['age'] = ''
        shs = validated(self.rows).levels['SHS']
        self.assertIn('study_hours', shs.dropped_features)
        self.assertIn('age', shs.usable_features)
        self.assertIsNone(shs.examples[0].features['age'])

    def test_identifiers_never_become_features(self):
        shs = validated(self.rows).levels['SHS']
        for column in ('record_id', 'student_key', 'snapshot_date', 'outcome', 'region'):
            self.assertNotIn(column, shs.usable_features)


class OutcomeLabellingTests(SimpleTestCase):
    snap = date(2025, 1, 1)

    def label(self, outcome, days=None, follow_up_days=None, policy='exclude'):
        outcome_date = self.snap + timedelta(days=days) if days is not None else None
        follow_up = self.snap + timedelta(days=follow_up_days) if follow_up_days is not None else None
        return label_for(outcome, self.snap, outcome_date, follow_up, HORIZON, policy)

    def test_withdrawal_within_and_after_horizon(self):
        self.assertEqual(self.label('WITHDREW', 30), (1, None))
        self.assertEqual(self.label('WITHDREW', HORIZON + 30), (0, None))

    def test_transfer_and_completion_are_not_dropout(self):
        self.assertEqual(self.label('TRANSFERRED', 30)[0], None)
        self.assertEqual(self.label('TRANSFERRED', HORIZON + 30), (0, None))
        self.assertEqual(self.label('COMPLETED_STAGE', 30), (0, None))

    def test_temporary_interruption_policies(self):
        self.assertEqual(self.label('TEMPORARY_INTERRUPTION', 30)[0], None)
        self.assertEqual(self.label('TEMPORARY_INTERRUPTION', 30, policy='positive'), (1, None))
        self.assertEqual(self.label('TEMPORARY_INTERRUPTION', 30, policy='negative'), (0, None))

    def test_continued_enrolment_needs_full_follow_up(self):
        self.assertEqual(self.label('CONTINUED_ENROLMENT', follow_up_days=HORIZON), (0, None))
        self.assertEqual(self.label('CONTINUED_ENROLMENT', follow_up_days=HORIZON - 1),
                         (None, 'follow_up_shorter_than_horizon'))


# --- training ---------------------------------------------------------------

class TrainingTests(SimpleTestCase):
    def test_insufficient_data_is_refused(self):
        shs = validated(fixture_rows(n_students=40)).levels['SHS']
        with self.assertRaisesRegex(TrainingError, 'Insufficient data'):
            train_level(shs, config(min_students=200))

    def test_single_outcome_class_is_refused(self):
        rows = [r for r in fixture_rows(n_students=300) if r['outcome'] != 'WITHDREW']
        shs = validated(rows).levels['SHS']
        with self.assertRaisesRegex(TrainingError, 'with a withdrawal outcome'):
            train_level(shs, config())

    def test_grouped_split_keeps_students_apart(self):
        shs = validated(fixture_rows()).levels['SHS']
        train, test, info = split_examples(shs.examples, config())
        self.assertFalse({e.student_key for e in train} & {e.student_key for e in test})
        self.assertEqual(info['student_overlap'], 0)
        self.assertEqual(info['train_records'] + info['test_records'], len(shs.examples))

    def test_chronological_split_respects_label_windows(self):
        shs = validated(fixture_rows()).levels['SHS']
        cutoff = date(2024, 3, 1)
        train, test, info = split_examples(shs.examples, config(split='chronological', cutoff_date=cutoff))
        self.assertTrue(all(e.snapshot_date + timedelta(days=HORIZON) <= cutoff for e in train))
        self.assertTrue(all(e.snapshot_date >= cutoff for e in test))
        self.assertFalse({e.student_key for e in train} & {e.student_key for e in test})
        self.assertGreater(info['train_records_excluded_label_window_after_cutoff'], 0)

    def test_leakage_screen_stops_training(self):
        rows = fixture_rows()
        for row in rows:  # an indicator that simply encodes the outcome
            row['disciplinary_incidents'] = '9' if row['outcome'] == 'WITHDREW' else '0'
        shs = validated(rows).levels['SHS']
        with self.assertRaisesRegex(TrainingError, 'Possible target leakage: disciplinary_incidents'):
            train_level(shs, config())
        model, _ = train_level(shs, config(allow_strong_predictors=('disciplinary_incidents',)))
        self.assertIsNotNone(model)

    def test_training_produces_calibrated_model_and_full_evaluation(self):
        shs = validated(fixture_rows()).levels['SHS']
        model, metadata = train_level(shs, config(), audit_columns=('region',))
        evaluation = metadata['evaluation']
        for key in ('roc_auc', 'pr_auc', 'brier_score', 'at_threshold', 'calibration', 'confidence_intervals_95'):
            self.assertIn(key, evaluation)
        at = evaluation['at_threshold']
        for key in ('precision', 'recall', 'f1', 'confusion_matrix', 'per_class'):
            self.assertIn(key, at)
        self.assertEqual(metadata['threshold_policy']['selected_on'], 'grouped out-of-fold training predictions')
        self.assertGreaterEqual(metadata['threshold_policy']['cross_validated_at_threshold']['recall'], 0.8)
        self.assertEqual(metadata['model_type'], 'logistic_regression')  # too few positives to compare
        self.assertIn('region', evaluation['subgroups'])
        self.assertEqual(metadata['split']['student_overlap'], 0)
        self.assertNotIn('student_key', model.feature_names)
        prob = model.predict_proba(to_matrix([SHS_VALID], model.feature_names, model.feature_types))[0, 1]
        self.assertTrue(0 <= prob <= 1)


# --- registry, service ----------------------------------------------------------

class ModelArtifactMixin:
    """Trains one fixture model per test class into a temporary directory."""

    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        cls.model_dir = tempfile.mkdtemp(prefix='nextstepguide-dropout-test-')
        cls._settings = override_settings(DROPOUT_MODEL_DIR=cls.model_dir)
        cls._settings.enable()
        shs = validated(fixture_rows()).levels['SHS']
        model, metadata = train_level(shs, config())
        metadata.update({
            'model_id': 'dropout-shs-test', 'model_name': 'test', 'trained_at': '2026-10-01T00:00:00+00:00',
            'trained_by': 'tests', 'dataset': {'version': 'test-fixture'},
        })
        cls.metadata = registry.save_candidate(model, metadata)

    @classmethod
    def tearDownClass(cls):
        cls._settings.disable()
        shutil.rmtree(cls.model_dir, ignore_errors=True)
        registry.clear_cache()
        super().tearDownClass()

    def setUp(self):
        super().setUp()
        registry.clear_cache()

    def approve(self, model_id='dropout-shs-test', level='SHS', sha=None):
        return DropoutModelApproval.objects.create(
            model_id=model_id, education_level=level, artifact_sha256=sha or self.metadata['artifact_sha256'],
            approved_by_name='Test reviewer', review_notes='Reviewed fixture evaluation for automated tests.',
        )

    def clean_shs(self):
        clean, errors = normalize_record('SHS', SHS_VALID)
        self.assertEqual(errors, [])
        return clean


class AssessmentServiceTests(ModelArtifactMixin, TestCase):
    def test_no_approved_model_gives_preliminary_checklist(self):
        result = dropout_model.assess('SHS', self.clean_shs())
        self.assertEqual(result['assessment_status'], dropout_model.PRELIMINARY_HEURISTIC)
        self.assertIsNone(result['risk_probability'])
        self.assertIsNone(result['risk_category'])
        self.assertIsNone(result['model'])
        self.assertEqual(result['contributing_indicators'], [])
        self.assertTrue(all(s['kind'] == 'warning_sign' for s in result['observed_circumstances']))
        self.assertNotEqual(result['model_version'], 'synthetic-demo-v1')
        self.assertIn('not a machine learning prediction', result['status_message'])

    @override_settings(DROPOUT_HEURISTIC_ENABLED=False)
    def test_checklist_disabled_means_unavailable(self):
        result = dropout_model.assess('SHS', self.clean_shs())
        self.assertEqual(result['assessment_status'], dropout_model.UNAVAILABLE)
        self.assertIsNone(result['risk_probability'])

    def test_approved_model_gives_identified_prediction(self):
        self.approve()
        result = dropout_model.assess('SHS', self.clean_shs())
        self.assertEqual(result['assessment_status'], dropout_model.MODEL_PREDICTION)
        self.assertEqual(result['model_version'], 'dropout-shs-test')
        self.assertEqual(result['model']['model_type'], 'logistic_regression')
        self.assertEqual(result['model']['validation_status'], 'approved_internal_validation')
        self.assertEqual(result['prediction_horizon_days'], HORIZON)
        self.assertIn(result['risk_category'], ('ELEVATED', 'NOT_ELEVATED'))
        self.assertTrue(0 <= result['risk_probability'] <= 1)
        self.assertTrue(all(i['kind'] == 'model_association' for i in result['contributing_indicators']))

    def test_other_levels_are_unaffected_by_an_shs_approval(self):
        self.approve()
        clean, _ = normalize_record('JHS', {f: SHS_VALID.get(f, 0 if t == 'number' else 'x')
                                            for f, t in LEVEL_FIELDS['JHS'].items()} | {
            'parent_guardian_support': 'Low', 'school_engagement': 'Low', 'repeated_class': False,
            'financial_difficulty': False, 'fee_difficulty': False, 'distance_transport_difficulty': False,
            'intention_to_continue_education': 'Yes', 'days_absent': 3})
        self.assertEqual(dropout_model.assess('JHS', clean)['assessment_status'], dropout_model.PRELIMINARY_HEURISTIC)

    def test_tampered_artifact_is_not_loaded_and_not_replaced_by_checklist(self):
        self.approve(sha='0' * 64)
        result = dropout_model.assess('SHS', self.clean_shs())
        self.assertEqual(result['assessment_status'], dropout_model.UNAVAILABLE)
        self.assertIsNone(result['risk_probability'])
        self.assertEqual(result['observed_circumstances'], [])

    def test_missing_artifact_is_unavailable(self):
        self.approve(model_id='dropout-shs-missing')
        result = dropout_model.assess('SHS', self.clean_shs())
        self.assertEqual(result['assessment_status'], dropout_model.UNAVAILABLE)

    def test_corrupted_artifact_is_unavailable(self):
        model_path, _ = registry.artifact_paths('dropout-shs-test')
        original = model_path.read_bytes()
        try:
            model_path.write_bytes(b'not a model')
            self.approve(sha=registry.file_sha256(model_path))
            with self.assertRaises(registry.ModelLoadError):
                registry.load_approved_model('SHS')
        finally:
            model_path.write_bytes(original)

    def test_sklearn_version_mismatch_is_unavailable(self):
        _, metadata_path = registry.artifact_paths('dropout-shs-test')
        original = metadata_path.read_text(encoding='utf-8')
        try:
            data = json.loads(original)
            data['environment']['sklearn'] = '0.1.0'
            metadata_path.write_text(json.dumps(data), encoding='utf-8')
            self.approve()
            with self.assertRaisesRegex(registry.ModelLoadError, 'scikit-learn'):
                registry.load_approved_model('SHS')
        finally:
            metadata_path.write_text(original, encoding='utf-8')

    def test_approval_for_wrong_level_is_refused(self):
        self.approve(level='JHS')
        with self.assertRaisesRegex(registry.ModelLoadError, 'different education level'):
            registry.load_approved_model('JHS')

    def test_path_traversal_model_ids_are_refused(self):
        with self.assertRaises(registry.ModelLoadError):
            registry.artifact_paths('../settings')

    def test_recommendations_follow_circumstances(self):
        signs = dropout_model.observed_circumstances('SHS', self.clean_shs())
        keys = {s['key'] for s in signs}
        self.assertTrue({'attendance', 'finance', 'family', 'intention'} <= keys)
        recs = dropout_model.recommendations_for(signs)
        self.assertTrue(recs[0].startswith('Hold a supportive'))
        self.assertTrue(any('financial support' in r for r in recs))
        self.assertFalse(any(word in ' '.join(recs).lower() for word in ('suspend', 'exclude', 'expel')))


# --- API ----------------------------------------------------------------------

def _counselor(email):
    user = User.objects.create_user(email=email, password='StrongPass123', role='counselor')
    return CounselorProfile.objects.create(user=user, full_name=f'Counselor {email}')


def _youth(email, counselor=None):
    user = User.objects.create_user(email=email, password='StrongPass123', role='youth')
    return YouthProfile.objects.create(user=user, full_name=f'Youth {email}', assigned_counselor=counselor)


class DropoutApiTests(ModelArtifactMixin, APITestCase):
    def setUp(self):
        super().setUp()
        self.counselor = _counselor('c1@example.com')
        self.other = _counselor('c2@example.com')
        self.youth = _youth('y1@example.com', self.counselor)
        self.other_youth = _youth('y2@example.com', self.other)
        self.client.force_authenticate(self.counselor.user)

    def predict(self, youth=None, data=None, level='SHS'):
        return self.client.post(reverse('dropout-predict'), {
            'youth_id': str((youth or self.youth).id), 'education_level': level, 'data': data or SHS_VALID,
        }, format='json')

    def test_youth_accounts_cannot_assess(self):
        self.client.force_authenticate(self.youth.user)
        self.assertEqual(self.predict().status_code, 403)

    def test_cannot_assess_youth_outside_roster(self):
        self.assertEqual(self.predict(youth=self.other_youth).status_code, 403)

    def test_input_validation(self):
        cases = [
            ({**SHS_VALID, 'attendance_rate': 140}, 'between'),
            ({**SHS_VALID, 'school_engagement': 'Excellent'}, 'must be one of'),
            ({**SHS_VALID, 'device_access': 'maybe'}, 'yes/true'),
            ({**SHS_VALID, 'student_name': 'Ama'}, 'not supported'),
            ({k: v for k, v in SHS_VALID.items() if k != 'age'}, 'age is required'),
        ]
        for data, fragment in cases:
            response = self.predict(data=data)
            self.assertEqual(response.status_code, 400, data)
            self.assertIn(fragment, json.dumps(response.data))

    def test_unsupported_education_level(self):
        self.assertEqual(self.predict(level='PRIMARY').status_code, 400)

    def test_checklist_response_structure_and_storage(self):
        response = self.predict()
        self.assertEqual(response.status_code, 201)
        body = response.data
        self.assertEqual(body['assessment_status'], 'PRELIMINARY_HEURISTIC')
        self.assertIsNone(body['risk_probability'])
        self.assertIsNone(body['risk_category'])
        self.assertIsNone(body['model'])
        self.assertTrue(body['observed_circumstances'])
        self.assertTrue(body['recommendations'])
        self.assertTrue(body['limitations'])
        self.assertTrue(body['saved'])
        row = DropoutRiskAssessment.objects.get(id=body['id'])
        self.assertEqual(row.assessment_type, 'PRELIMINARY_HEURISTIC')
        self.assertEqual(row.input_data['device_access'], False)  # stored normalised

    def test_model_response_is_identified_and_stored(self):
        self.approve()
        body = self.predict().data
        self.assertEqual(body['assessment_status'], 'MODEL_PREDICTION')
        self.assertEqual(body['model_version'], 'dropout-shs-test')
        self.assertEqual(body['model']['dataset_version'], 'test-fixture')
        self.assertEqual(body['prediction_horizon_days'], HORIZON)
        row = DropoutRiskAssessment.objects.get(id=body['id'])
        self.assertEqual(row.assessment_type, 'MODEL_PREDICTION')
        self.assertEqual(row.assessment_metadata['model']['model_id'], 'dropout-shs-test')

    def test_unavailable_model_is_not_saved(self):
        self.approve(sha='f' * 64)
        before = DropoutRiskAssessment.objects.count()
        response = self.predict()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['assessment_status'], 'UNAVAILABLE')
        self.assertFalse(response.data['saved'])
        self.assertEqual(DropoutRiskAssessment.objects.count(), before)

    def test_follow_up_is_recorded_and_assessment_stays_immutable(self):
        assessment_id = self.predict().data['id']
        url = reverse('dropout-assessment-detail', args=[assessment_id])
        response = self.client.patch(url, {
            'counselor_notes': 'Family moved recently; agreed weekly check-in.',
            'intervention_appropriate': True,
            'risk_level': 'ELEVATED', 'assessment_type': 'MODEL_PREDICTION',
        }, format='json')
        self.assertEqual(response.status_code, 200)
        row = DropoutRiskAssessment.objects.get(id=assessment_id)
        self.assertTrue(row.intervention_appropriate)
        self.assertIsNotNone(row.follow_up_recorded_at)
        self.assertIsNone(row.risk_level)
        self.assertEqual(row.assessment_type, 'PRELIMINARY_HEURISTIC')

    def test_other_counselors_cannot_see_or_update_assessments(self):
        assessment_id = self.predict().data['id']
        self.client.force_authenticate(self.other.user)
        url = reverse('dropout-assessment-detail', args=[assessment_id])
        self.assertEqual(self.client.get(url).status_code, 404)
        self.assertEqual(self.client.patch(url, {'counselor_notes': 'x'}, format='json').status_code, 404)
        self.assertEqual(self.client.get(reverse('dropout-assessment-list')).data['count'], 0)

    def test_assessments_cannot_be_created_or_deleted_directly(self):
        assessment_id = self.predict().data['id']
        self.assertEqual(self.client.post(reverse('dropout-assessment-list'), {}, format='json').status_code, 405)
        url = reverse('dropout-assessment-detail', args=[assessment_id])
        self.assertEqual(self.client.delete(url).status_code, 405)

    def test_model_status_endpoint(self):
        body = self.client.get(reverse('dropout-models')).data['levels']
        self.assertEqual(body['SHS']['status'], 'PRELIMINARY_HEURISTIC')
        self.approve()
        registry.clear_cache()
        body = self.client.get(reverse('dropout-models')).data['levels']
        self.assertEqual(body['SHS']['status'], 'MODEL_PREDICTION')
        self.assertEqual(body['SHS']['model']['model_id'], 'dropout-shs-test')
        self.assertEqual(body['JHS']['status'], 'PRELIMINARY_HEURISTIC')

    def test_summary_separates_checklists_from_model_categories(self):
        self.predict()
        DropoutRiskAssessment.objects.create(
            youth=_youth('y3@example.com', self.counselor), counselor=self.counselor, education_level='BASIC',
            risk_factors=['No major risk indicators identified'], model_version='legacy-heuristic-rules-v1',
        )
        body = self.client.get(reverse('dropout-summary')).data
        self.assertEqual(body['total_assessed'], 2)
        self.assertEqual(body['model_predictions']['elevated'], 0)
        self.assertEqual(body['preliminary_checklists'], {'preliminary_checklists': 2, 'with_warning_signs': 1})
        self.assertNotIn('Youth', json.dumps(body))  # counts only, no names

    def test_summary_counts_follow_ups_per_level(self):
        assessment_id = self.predict().data['id']
        body = self.client.get(reverse('dropout-summary')).data
        self.assertEqual(body['follow_up_recorded'], 0)
        level = DropoutRiskAssessment.objects.get(id=assessment_id).education_level
        self.client.patch(
            reverse('dropout-assessment-detail', args=[assessment_id]), {'counselor_notes': 'Called home.'}, format='json'
        )
        body = self.client.get(reverse('dropout-summary')).data
        self.assertEqual(body['follow_up_recorded'], 1)
        self.assertEqual(body['by_education_level'][level]['follow_up_recorded'], 1)


class LegacyRelabelMigrationTests(TestCase):
    def test_legacy_rule_scores_are_relabelled_not_lost(self):
        from importlib import import_module

        migration = import_module('risk.migrations.0004_dropout_assessment_status_and_model_approvals')
        counselor = _counselor('legacy-c@example.com')
        row = DropoutRiskAssessment.objects.create(
            youth=_youth('legacy-y@example.com', counselor), counselor=counselor, education_level='TERTIARY',
            risk_probability='0.7400', risk_level='HIGH', model_version='synthetic-demo-v1',
            risk_factors=['Low attendance'],
        )
        migration.relabel_legacy_assessments(django_apps, None)
        row.refresh_from_db()
        self.assertEqual(row.assessment_type, 'PRELIMINARY_HEURISTIC')
        self.assertIsNone(row.risk_probability)
        self.assertIsNone(row.risk_level)
        self.assertEqual(row.model_version, 'legacy-heuristic-rules-v1')
        self.assertEqual(row.assessment_metadata['legacy_rule_band'], 'HIGH')
        self.assertEqual(row.assessment_metadata['legacy_rule_score'], '0.7400')


# --- management commands ----------------------------------------------------------

class TrainingCommandTests(TestCase):
    def setUp(self):
        self.model_dir = tempfile.mkdtemp(prefix='nextstepguide-dropout-cmd-')
        self.work = Path(tempfile.mkdtemp(prefix='nextstepguide-dropout-data-'))
        self._settings = override_settings(DROPOUT_MODEL_DIR=self.model_dir)
        self._settings.enable()

    def tearDown(self):
        self._settings.disable()
        shutil.rmtree(self.model_dir, ignore_errors=True)
        shutil.rmtree(self.work, ignore_errors=True)

    def run_train(self, path, *extra):
        out = StringIO()
        call_command('train_dropout_models', str(path), '--dataset-version', 'fixture', '--horizon-days',
                     str(HORIZON), '--target-recall', '0.8', '--bootstrap-samples', '10', *extra, stdout=out)
        return out.getvalue()

    def test_missing_dataset_stops_without_creating_a_model(self):
        with self.assertRaisesRegex(CommandError, 'No model was created'):
            self.run_train(self.work / 'absent.csv')
        self.assertEqual(list(Path(self.model_dir).iterdir()), [])

    def test_insufficient_data_stops_with_explanation(self):
        path = self.work / 'small.csv'
        write_csv(path, fixture_rows(n_students=50))
        with self.assertRaisesRegex(CommandError, 'No model was trained'):
            self.run_train(path, '--levels', 'SHS')
        self.assertEqual(list(Path(self.model_dir).iterdir()), [])

    def test_validate_only_trains_nothing(self):
        path = self.work / 'data.csv'
        write_csv(path, fixture_rows(n_students=50))
        output = self.run_train(path, '--validate-only')
        self.assertIn('No model was trained', output)
        self.assertEqual(list(Path(self.model_dir).iterdir()), [])

    def test_train_then_approve_flow(self):
        path = self.work / 'data.csv'
        write_csv(path, fixture_rows())
        output = self.run_train(path, '--levels', 'SHS', '--min-students', '100', '--min-positive-students', '20',
                                '--min-test-positives', '5')
        self.assertIn('NOT used for predictions until reviewed', output)
        model_id = next(Path(self.model_dir).iterdir()).name
        self.assertEqual(json.loads((Path(self.model_dir) / model_id / 'metadata.json').read_text())['status'],
                         'candidate')
        with self.assertRaisesRegex(CommandError, 'confirm-reviewed'):
            call_command('approve_dropout_model', model_id, '--approved-by-name', 'Reviewer',
                         '--notes', 'Reviewed held-out evaluation and calibration.', stdout=StringIO())
        call_command('approve_dropout_model', model_id, '--approved-by-name', 'Reviewer',
                     '--notes', 'Reviewed held-out evaluation and calibration.', '--confirm-reviewed',
                     stdout=StringIO())
        self.assertTrue(DropoutModelApproval.objects.get(model_id=model_id).is_active)
        call_command('revoke_dropout_model', model_id, '--reason', 'Test revocation', stdout=StringIO())
        self.assertFalse(DropoutModelApproval.objects.get(model_id=model_id).is_active)

    def test_approve_refuses_modified_artifact(self):
        path = self.work / 'data.csv'
        write_csv(path, fixture_rows())
        self.run_train(path, '--levels', 'SHS', '--min-students', '100', '--min-positive-students', '20',
                       '--min-test-positives', '5')
        model_id = next(Path(self.model_dir).iterdir()).name
        with open(Path(self.model_dir) / model_id / 'model.joblib', 'ab') as handle:
            handle.write(b'tampered')
        with self.assertRaisesRegex(CommandError, 'does not match'):
            call_command('approve_dropout_model', model_id, '--approved-by-name', 'Reviewer',
                         '--notes', 'Reviewed held-out evaluation and calibration.', '--confirm-reviewed',
                         stdout=StringIO())
