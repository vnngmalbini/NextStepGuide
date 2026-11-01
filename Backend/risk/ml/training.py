"""Training and evaluation of per-level dropout early-warning models.

Procedure (documented in DROPOUT_MODEL.md):

1. Data sufficiency is checked per education level; a level without enough
   independent students and outcomes in both classes is skipped, never
   forced.
2. Students, not rows, are split into training and held-out test sets
   (grouped stratified split, or a chronological cutoff), so no student's
   snapshots appear on both sides.
3. A univariate screen on the training set flags indicators that separate
   the outcome almost perfectly (a sign of target leakage) and stops.
4. Logistic Regression is the baseline. Histogram gradient boosting is
   compared only when the training set has enough positive cases, using
   grouped cross-validation on the training set; the simpler model is kept
   unless the complex one is clearly better.
5. Probabilities are calibrated (Platt scaling on out-of-fold scores).
6. The operating threshold is chosen on out-of-fold training predictions to
   meet the target recall set by the operator, never on the test set.
7. The held-out test set is scored once. Metrics carry student-level
   bootstrap confidence intervals; subgroup performance is reported only
   where groups are large enough.

Everything here operates only on the records it is given. It never creates
records, labels, or metrics.
"""

import hashlib
import json
import platform
from dataclasses import asdict, dataclass, field
from datetime import date, datetime, timezone

import numpy as np
import sklearn
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    average_precision_score,
    brier_score_loss,
    confusion_matrix,
    precision_recall_fscore_support,
    roc_auc_score,
)
from sklearn.model_selection import StratifiedGroupKFold, cross_val_predict
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

from ..dropout_schema import LEVEL_FIELDS

MISSING_CATEGORY = '__missing__'
COMPARISON_MIN_TRAIN_POSITIVES = 200
COMPLEX_MODEL_MIN_GAIN = 0.02  # PR-AUC improvement needed to prefer the complex model
LEAKAGE_AUC = 0.95
MIN_GROUP_RECORDS = 50
MIN_GROUP_POSITIVES = 5


class TrainingError(Exception):
    """Training for a level cannot proceed. The message says why."""


@dataclass
class TrainingConfig:
    horizon_days: int
    target_recall: float
    dataset_version: str
    interruption_policy: str = 'exclude'
    split: str = 'grouped'              # 'grouped' or 'chronological'
    cutoff_date: date = None            # required for 'chronological'
    test_fraction: float = 0.2
    seed: int = 42
    min_students: int = 200
    min_positive_students: int = 50
    min_negative_students: int = 50
    min_test_positives: int = 15
    cv_folds: int = 5
    bootstrap_samples: int = 1000
    allow_strong_predictors: tuple = ()
    trained_by: str = ''

    def as_metadata(self):
        data = asdict(self)
        data['cutoff_date'] = self.cutoff_date.isoformat() if self.cutoff_date else None
        data['allow_strong_predictors'] = list(self.allow_strong_predictors)
        return data


class CalibratedModel:
    """A fitted scikit-learn pipeline plus a Platt-scaling calibrator fitted
    on its out-of-fold decision scores. `predict_proba` returns calibrated
    probabilities; `base` stays available for coefficient-based
    explanations of linear models.
    """

    def __init__(self, base, calibrator, feature_names, feature_types):
        self.base = base
        self.calibrator = calibrator
        self.feature_names = list(feature_names)
        self.feature_types = dict(feature_types)

    def decision_function(self, X):
        return self.base.decision_function(X)

    def predict_proba(self, X):
        scores = self.decision_function(X).reshape(-1, 1)
        return self.calibrator.predict_proba(scores)


# --- feature matrices -------------------------------------------------------

def feature_types_for(level, features):
    return {f: LEVEL_FIELDS[level][f] for f in features}


def to_matrix(records, features, feature_types):
    """Build the 2-D object array the pipeline expects from normalised
    indicator dicts (as produced by dropout_schema.normalize_record)."""
    matrix = np.empty((len(records), len(features)), dtype=object)
    for i, record in enumerate(records):
        for j, feature in enumerate(features):
            value = record.get(feature)
            kind = feature_types[feature]
            if kind in ('choice', 'text'):
                matrix[i, j] = MISSING_CATEGORY if value is None else str(value)
            elif value is None:
                matrix[i, j] = np.nan
            else:
                matrix[i, j] = float(value)
    return matrix


def build_preprocessor(features, feature_types):
    numeric = [i for i, f in enumerate(features) if feature_types[f] == 'number']
    boolean = [i for i, f in enumerate(features) if feature_types[f] == 'boolean']
    categorical = [i for i, f in enumerate(features) if feature_types[f] in ('choice', 'text')]
    transformers = []
    if numeric:
        transformers.append(('numeric', Pipeline([
            ('impute', SimpleImputer(strategy='median', add_indicator=True)),
            ('scale', StandardScaler()),
        ]), numeric))
    if boolean:
        transformers.append(('boolean', SimpleImputer(strategy='most_frequent', add_indicator=True), boolean))
    if categorical:
        transformers.append(('categorical', OneHotEncoder(
            handle_unknown='infrequent_if_exist', min_frequency=10, sparse_output=False,
        ), categorical))
    return ColumnTransformer(transformers, sparse_threshold=0)


def candidate_pipelines(features, feature_types, seed):
    return {
        'logistic_regression': Pipeline([
            ('preprocess', build_preprocessor(features, feature_types)),
            ('model', LogisticRegression(max_iter=5000, C=1.0)),
        ]),
        'hist_gradient_boosting': Pipeline([
            ('preprocess', build_preprocessor(features, feature_types)),
            ('model', HistGradientBoostingClassifier(
                max_depth=3, learning_rate=0.05, max_iter=200, l2_regularization=1.0, random_state=seed,
            )),
        ]),
    }


# --- splitting ----------------------------------------------------------------

def split_examples(examples, config):
    """Return (train, test, split_info). No student is in both sets."""
    if config.split == 'chronological':
        if config.cutoff_date is None:
            raise TrainingError('A chronological split needs --cutoff-date.')
        horizon = config.horizon_days
        # Training labels must have been observable before the cutoff;
        # otherwise the model learns from outcomes that happen after it.
        train = [e for e in examples
                 if e.snapshot_date < config.cutoff_date
                 and (e.snapshot_date.toordinal() + horizon) <= config.cutoff_date.toordinal()]
        label_window_excluded = sum(1 for e in examples if e.snapshot_date < config.cutoff_date) - len(train)
        train_students = {e.student_key for e in train}
        later = [e for e in examples if e.snapshot_date >= config.cutoff_date]
        test = [e for e in later if e.student_key not in train_students]
        info = {
            'strategy': 'chronological',
            'cutoff_date': config.cutoff_date.isoformat(),
            'train_records_excluded_label_window_after_cutoff': label_window_excluded,
            'test_records_excluded_student_in_training': len(later) - len(test),
        }
    elif config.split == 'grouped':
        groups = np.array([e.student_key for e in examples])
        labels = np.array([e.label for e in examples])
        n_splits = max(2, round(1 / config.test_fraction))
        splitter = StratifiedGroupKFold(n_splits=n_splits, shuffle=True, random_state=config.seed)
        train_idx, test_idx = next(splitter.split(np.zeros(len(examples)), labels, groups))
        train = [examples[i] for i in train_idx]
        test = [examples[i] for i in test_idx]
        info = {'strategy': 'grouped_stratified', 'test_fraction': round(1 / n_splits, 4)}
    else:
        raise TrainingError(f'Unknown split strategy {config.split!r}.')

    overlap = {e.student_key for e in train} & {e.student_key for e in test}
    if overlap:  # defensive: both strategies above already prevent this
        raise TrainingError(f'{len(overlap)} student(s) appear in both training and test sets.')
    info.update({
        'train_records': len(train), 'test_records': len(test),
        'train_students': len({e.student_key for e in train}),
        'test_students': len({e.student_key for e in test}),
        'train_positives': sum(e.label for e in train), 'test_positives': sum(e.label for e in test),
        'student_overlap': 0,
    })
    return train, test, info


# --- checks -----------------------------------------------------------------

def check_sufficiency(level_data, config):
    problems = []
    students = level_data.n_students
    positive_students = level_data.n_positive_students
    negative_students = len({e.student_key for e in level_data.examples if e.label == 0})
    if students < config.min_students:
        problems.append(f'{students} independent students (minimum {config.min_students})')
    if positive_students < config.min_positive_students:
        problems.append(f'{positive_students} students with a withdrawal outcome (minimum {config.min_positive_students})')
    if negative_students < config.min_negative_students:
        problems.append(f'{negative_students} students without one (minimum {config.min_negative_students})')
    if not level_data.usable_features:
        problems.append('no indicator with acceptable missingness')
    if problems:
        raise TrainingError('Insufficient data: ' + '; '.join(problems) + '.')


def leakage_screen(X, y, features, feature_types, allowed):
    """Flag numeric/boolean indicators that alone separate the outcome
    almost perfectly in the training data."""
    flagged = {}
    for j, feature in enumerate(features):
        if feature_types[feature] not in ('number', 'boolean') or feature in allowed:
            continue
        column = X[:, j].astype(float)
        mask = ~np.isnan(column)
        if mask.sum() < 30 or len(set(y[mask])) < 2 or len(set(column[mask])) < 2:
            continue
        auc = roc_auc_score(y[mask], column[mask])
        separation = max(auc, 1 - auc)
        if separation >= LEAKAGE_AUC:
            flagged[feature] = round(separation, 4)
    if flagged:
        details = ', '.join(f'{f} (AUC {a})' for f, a in flagged.items())
        raise TrainingError(
            f'Possible target leakage: {details} alone separates the outcome almost perfectly. '
            'Check that it was recorded before the outcome. Re-run with --allow-strong-predictor '
            'only after confirming it is genuinely available at prediction time.'
        )


# --- metrics ----------------------------------------------------------------

def _threshold_for_recall(y, prob, target_recall):
    """Highest threshold whose recall on (y, prob) is at least target_recall."""
    positives = y.sum()
    for threshold in np.unique(prob)[::-1]:
        if (prob[y == 1] >= threshold).sum() / positives >= target_recall:
            return float(threshold)
    return float(prob.min())


def threshold_metrics(y, prob, threshold):
    predicted = (prob >= threshold).astype(int)
    tn, fp, fn, tp = confusion_matrix(y, predicted, labels=[0, 1]).ravel()
    precision, recall, f1, support = precision_recall_fscore_support(
        y, predicted, labels=[0, 1], zero_division=0,
    )
    return {
        'threshold': round(float(threshold), 6),
        'precision': round(float(precision[1]), 4),
        'recall': round(float(recall[1]), 4),
        'f1': round(float(f1[1]), 4),
        'specificity': round(float(tn / (tn + fp)) if (tn + fp) else 0.0, 4),
        'alert_rate': round(float(predicted.mean()), 4),
        'confusion_matrix': {'tn': int(tn), 'fp': int(fp), 'fn': int(fn), 'tp': int(tp)},
        'per_class': {
            'continued (0)': {'precision': round(float(precision[0]), 4), 'recall': round(float(recall[0]), 4),
                              'f1': round(float(f1[0]), 4), 'support': int(support[0])},
            'withdrew (1)': {'precision': round(float(precision[1]), 4), 'recall': round(float(recall[1]), 4),
                             'f1': round(float(f1[1]), 4), 'support': int(support[1])},
        },
    }


def calibration_table(y, prob, max_bins=10):
    """Observed vs mean predicted rate in quantile bins, plus the expected
    calibration error (ECE)."""
    n_bins = int(max(2, min(max_bins, len(y) // 30)))
    edges = np.unique(np.quantile(prob, np.linspace(0, 1, n_bins + 1)))
    bins = []
    ece = 0.0
    for i in range(len(edges) - 1):
        upper_inclusive = i == len(edges) - 2
        mask = (prob >= edges[i]) & ((prob <= edges[i + 1]) if upper_inclusive else (prob < edges[i + 1]))
        if not mask.any():
            continue
        predicted = float(prob[mask].mean())
        observed = float(y[mask].mean())
        ece += mask.mean() * abs(predicted - observed)
        bins.append({'records': int(mask.sum()), 'mean_predicted': round(predicted, 4), 'observed_rate': round(observed, 4)})
    return {'bins': bins, 'expected_calibration_error': round(float(ece), 4)}


def _ranking_metrics(y, prob):
    return {
        'roc_auc': float(roc_auc_score(y, prob)),
        'pr_auc': float(average_precision_score(y, prob)),
        'brier': float(brier_score_loss(y, prob)),
    }


def bootstrap_intervals(y, prob, groups, threshold, samples, seed):
    """95% percentile intervals from resampling *students* with replacement."""
    if samples <= 0:
        return {}
    rng = np.random.default_rng(seed)
    unique = np.unique(groups)
    index_by_group = {g: np.flatnonzero(groups == g) for g in unique}
    values = {k: [] for k in ('roc_auc', 'pr_auc', 'brier', 'precision', 'recall')}
    for _ in range(samples):
        chosen = rng.choice(unique, size=len(unique), replace=True)
        idx = np.concatenate([index_by_group[g] for g in chosen])
        ys, ps = y[idx], prob[idx]
        if len(set(ys)) < 2:
            continue
        ranking = _ranking_metrics(ys, ps)
        predicted = ps >= threshold
        tp = int((predicted & (ys == 1)).sum())
        values['roc_auc'].append(ranking['roc_auc'])
        values['pr_auc'].append(ranking['pr_auc'])
        values['brier'].append(ranking['brier'])
        values['recall'].append(tp / int((ys == 1).sum()))
        values['precision'].append(tp / int(predicted.sum()) if predicted.any() else 0.0)
    return {
        k: {'low': round(float(np.percentile(v, 2.5)), 4), 'high': round(float(np.percentile(v, 97.5)), 4),
            'resamples': len(v)}
        for k, v in values.items() if v
    }


def subgroup_metrics(test, y, prob, threshold, audit_columns):
    report = {}
    for column in audit_columns:
        groups = {}
        values = np.array([e.audit.get(column) or 'unrecorded' for e in test], dtype=object)
        for value in sorted(set(values)):
            mask = values == value
            positives = int(y[mask].sum())
            if mask.sum() < MIN_GROUP_RECORDS or positives < MIN_GROUP_POSITIVES or positives == mask.sum():
                groups[value] = {'records': int(mask.sum()), 'status': 'insufficient data for a reliable estimate'}
                continue
            predicted = prob[mask] >= threshold
            tp = int((predicted & (y[mask] == 1)).sum())
            groups[value] = {
                'records': int(mask.sum()),
                'positives': positives,
                'roc_auc': round(float(roc_auc_score(y[mask], prob[mask])), 4),
                'recall': round(tp / positives, 4),
                'precision': round(tp / int(predicted.sum()), 4) if predicted.any() else 0.0,
                'alert_rate': round(float(predicted.mean()), 4),
            }
        report[column] = groups
    return report


# --- training -----------------------------------------------------------------

def _cv_splits(X, y, groups, folds, seed):
    positive_groups = len(set(groups[y == 1]))
    n_splits = min(folds, positive_groups)
    if n_splits < 2:
        raise TrainingError('Too few students with a withdrawal outcome in the training set for cross-validation.')
    splitter = StratifiedGroupKFold(n_splits=n_splits, shuffle=True, random_state=seed)
    return list(splitter.split(X, y, groups))


def _fit_platt(oof_scores, y):
    calibrator = LogisticRegression(C=1e6, max_iter=1000)
    calibrator.fit(oof_scores.reshape(-1, 1), y)
    return calibrator


def train_level(level_data, config, audit_columns=()):
    """Train and evaluate one level. Returns (model, metadata) or raises
    TrainingError explaining what is missing."""
    check_sufficiency(level_data, config)
    features = list(level_data.usable_features)
    feature_types = feature_types_for(level_data.level, features)

    train, test, split_info = split_examples(level_data.examples, config)
    if split_info['test_positives'] < config.min_test_positives:
        raise TrainingError(
            f'The held-out test set has {split_info["test_positives"]} withdrawal outcomes '
            f'(minimum {config.min_test_positives}); evaluation would not be meaningful.'
        )
    if split_info['test_records'] - split_info['test_positives'] == 0:
        raise TrainingError('The held-out test set has no non-withdrawal outcomes.')

    X_train = to_matrix([e.features for e in train], features, feature_types)
    y_train = np.array([e.label for e in train])
    g_train = np.array([e.student_key for e in train])
    X_test = to_matrix([e.features for e in test], features, feature_types)
    y_test = np.array([e.label for e in test])
    g_test = np.array([e.student_key for e in test])

    leakage_screen(X_train, y_train, features, feature_types, set(config.allow_strong_predictors))

    splits = _cv_splits(X_train, y_train, g_train, config.cv_folds, config.seed)
    candidates = candidate_pipelines(features, feature_types, config.seed)
    if int(y_train.sum()) < COMPARISON_MIN_TRAIN_POSITIVES:
        compared = {'logistic_regression': candidates['logistic_regression']}
        comparison_note = (
            f'Only the Logistic Regression baseline was trained: {int(y_train.sum())} training positives '
            f'(< {COMPARISON_MIN_TRAIN_POSITIVES}) cannot support a meaningful comparison with a more complex model.'
        )
    else:
        compared = candidates
        comparison_note = 'Candidates compared by grouped cross-validated PR-AUC on the training set.'

    oof = {}
    comparison = {}
    for name, pipeline in compared.items():
        scores = cross_val_predict(pipeline, X_train, y_train, cv=splits, method='decision_function')
        oof[name] = scores
        comparison[name] = {
            'cv_roc_auc': round(float(roc_auc_score(y_train, scores)), 4),
            'cv_pr_auc': round(float(average_precision_score(y_train, scores)), 4),
        }
    selected = 'logistic_regression'
    if 'hist_gradient_boosting' in comparison and (
        comparison['hist_gradient_boosting']['cv_pr_auc']
        >= comparison['logistic_regression']['cv_pr_auc'] + COMPLEX_MODEL_MIN_GAIN
    ):
        selected = 'hist_gradient_boosting'

    base = compared[selected]
    base.fit(X_train, y_train)
    calibrator = _fit_platt(oof[selected], y_train)
    model = CalibratedModel(base, calibrator, features, feature_types)

    oof_prob = calibrator.predict_proba(oof[selected].reshape(-1, 1))[:, 1]
    threshold = _threshold_for_recall(y_train, oof_prob, config.target_recall)
    cv_at_threshold = threshold_metrics(y_train, oof_prob, threshold)

    test_prob = model.predict_proba(X_test)[:, 1]
    ranking = _ranking_metrics(y_test, test_prob)
    evaluation = {
        'roc_auc': round(ranking['roc_auc'], 4),
        'pr_auc': round(ranking['pr_auc'], 4),
        'pr_auc_baseline_prevalence': round(float(y_test.mean()), 4),
        'brier_score': round(ranking['brier'], 4),
        'at_threshold': threshold_metrics(y_test, test_prob, threshold),
        'calibration': calibration_table(y_test, test_prob),
        'confidence_intervals_95': bootstrap_intervals(
            y_test, test_prob, g_test, threshold, config.bootstrap_samples, config.seed,
        ),
        'subgroups': subgroup_metrics(test, y_test, test_prob, threshold, audit_columns),
    }

    limitations = [
        'Evaluated on a held-out portion of the same historical dataset (internal validation only); '
        'not externally validated on other schools, regions or years.',
        'Associations learned from historical records are not causes; indicators that raise the estimate '
        'do not explain why a particular student may leave education.',
        f'Estimates refer to confirmed withdrawal within {config.horizon_days} days of the assessment.',
    ]
    if config.interruption_policy == 'exclude':
        limitations.append('Temporary interruptions and transfers within the horizon were excluded from training.')
    if level_data.dropped_features:
        limitations.append(
            'Indicators excluded for missingness: ' + ', '.join(sorted(level_data.dropped_features)) + '.'
        )
    if not evaluation['subgroups']:
        limitations.append('No subgroup columns were supplied, so performance across student groups was not evaluated.')

    metadata = {
        'education_level': level_data.level,
        'model_type': selected,
        'features': [{'name': f, 'type': feature_types[f]} for f in features],
        'prediction_horizon_days': config.horizon_days,
        'outcome_definition': (
            f'Positive = confirmed withdrawal (outcome WITHDREW) within {config.horizon_days} days of the '
            f'snapshot; temporary interruption policy: {config.interruption_policy}; transfers within the '
            'horizon excluded; completion and observed continued enrolment are negative.'
        ),
        'dataset_summary': level_data.summary(),
        'split': split_info,
        'candidates': comparison,
        'comparison_note': comparison_note,
        'calibration_method': 'Platt scaling fitted on grouped out-of-fold decision scores',
        'threshold_policy': {
            'target_recall': config.target_recall,
            'selected_on': 'grouped out-of-fold training predictions',
            'threshold': round(threshold, 6),
            'cross_validated_at_threshold': cv_at_threshold,
        },
        'evaluation': evaluation,
        'limitations': limitations,
        'training_config': config.as_metadata(),
    }
    return model, metadata


def environment_info():
    return {
        'python': platform.python_version(),
        'sklearn': sklearn.__version__,
        'numpy': np.__version__,
    }


def file_sha256(path):
    digest = hashlib.sha256()
    with open(path, 'rb') as handle:
        for chunk in iter(lambda: handle.read(1 << 20), b''):
            digest.update(chunk)
    return digest.hexdigest()


def new_model_id(level):
    return f'dropout-{level.lower()}-{datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")}'


def to_json(data):
    return json.dumps(data, indent=2, sort_keys=True, default=str)
