"""Train dropout early-warning models from an approved, labelled dataset.

    python manage.py train_dropout_models data/private/dropout_history.csv \\
        --dataset-version 2026-T1-v1 --horizon-days 180 --target-recall 0.8

Models are saved as unapproved *candidates*; nothing is used for
predictions until an administrator reviews the evaluation and runs
approve_dropout_model. See risk/DROPOUT_MODEL.md for the dataset schema.
"""

from datetime import date, datetime, timezone
from pathlib import Path

from django.core.management.base import BaseCommand, CommandError

from risk.dropout_schema import EDUCATION_LEVELS
from risk.ml import registry
from risk.ml.dataset import AUDIT_COLUMNS, INTERRUPTION_POLICIES, DatasetError, load_csv, validate_dataset
from risk.ml.training import TrainingConfig, TrainingError, file_sha256, new_model_id, train_level

DEFAULTS = TrainingConfig(horizon_days=1, target_recall=0.5, dataset_version='')


class Command(BaseCommand):
    help = 'Validate an approved labelled dropout dataset and train candidate models per education level.'

    def add_arguments(self, parser):
        parser.add_argument('dataset', type=str, help='Path to the approved CSV (see risk/DROPOUT_MODEL.md).')
        parser.add_argument('--dataset-version', required=True,
                            help='Version label agreed with the data owner, recorded in model metadata.')
        parser.add_argument('--horizon-days', type=int, required=True,
                            help='Prediction horizon: withdrawal within this many days of the snapshot.')
        parser.add_argument('--target-recall', type=float, required=True,
                            help='Share of students who later withdrew that the follow-up threshold should '
                                 'flag (0-1), chosen from the agreed cost of missed vs unnecessary follow-ups.')
        parser.add_argument('--interruption-policy', choices=INTERRUPTION_POLICIES, default='exclude',
                            help='How a temporary interruption within the horizon is labelled (default: exclude).')
        parser.add_argument('--split', choices=('grouped', 'chronological'), default='grouped')
        parser.add_argument('--cutoff-date', type=date.fromisoformat,
                            help='YYYY-MM-DD; required for --split chronological.')
        parser.add_argument('--levels', nargs='+', choices=EDUCATION_LEVELS, default=list(EDUCATION_LEVELS))
        parser.add_argument('--audit-columns', nargs='*', choices=AUDIT_COLUMNS, default=[],
                            help='Columns used only to report performance across groups, never as features.')
        parser.add_argument('--allow-strong-predictor', action='append', default=[],
                            help='Indicator confirmed to be available at prediction time despite separating '
                                 'the outcome strongly (repeatable).')
        parser.add_argument('--seed', type=int, default=DEFAULTS.seed)
        parser.add_argument('--bootstrap-samples', type=int, default=DEFAULTS.bootstrap_samples)
        parser.add_argument('--min-students', type=int, default=DEFAULTS.min_students)
        parser.add_argument('--min-positive-students', type=int, default=DEFAULTS.min_positive_students)
        parser.add_argument('--min-test-positives', type=int, default=DEFAULTS.min_test_positives)
        parser.add_argument('--trained-by', default='', help='Name or role of the person running training.')
        parser.add_argument('--validate-only', action='store_true',
                            help='Validate the dataset and report its composition without training.')

    def handle(self, *args, **options):
        if not 0 < options['target_recall'] < 1:
            raise CommandError('--target-recall must be between 0 and 1.')
        if options['horizon_days'] <= 0:
            raise CommandError('--horizon-days must be positive.')
        if options['split'] == 'chronological' and not options['cutoff_date']:
            raise CommandError('--split chronological requires --cutoff-date.')
        for name in ('min_students', 'min_positive_students', 'min_test_positives'):
            if options[name] < getattr(DEFAULTS, name):
                self.stdout.write(self.style.WARNING(
                    f'--{name.replace("_", "-")} {options[name]} is below the default floor '
                    f'{getattr(DEFAULTS, name)}; this is recorded in the model metadata.'
                ))

        dataset_path = Path(options['dataset'])
        try:
            header, rows = load_csv(dataset_path)
            report = validate_dataset(
                header, rows, options['horizon_days'], options['interruption_policy'],
            )
        except DatasetError as exc:
            raise CommandError(
                'The dataset cannot be used for training. No model was created.\n  - '
                + '\n  - '.join(exc.problems)
            )

        audit_columns = [c for c in options['audit_columns'] if c in report.audit_columns]
        missing_audit = sorted(set(options['audit_columns']) - set(audit_columns))
        if missing_audit:
            raise CommandError(f'Audit column(s) not in the dataset: {", ".join(missing_audit)}.')

        self.stdout.write(f'Dataset: {dataset_path.name} ({report.row_count} rows), version {options["dataset_version"]}')
        self.stdout.write(f'Prediction horizon: {report.horizon_days} days; interruption policy: '
                          f'{report.interruption_policy}')
        for warning in report.warnings:
            self.stdout.write(self.style.WARNING(f'Warning: {warning}'))
        for level in options['levels']:
            summary = report.levels[level].summary()
            self.stdout.write(
                f'  {level}: {summary["records"]} labelled records, {summary["students"]} students, '
                f'{summary["positive_students"]} with withdrawal; excluded {summary["excluded_records"] or "none"}'
            )
        if options['validate_only']:
            self.stdout.write(self.style.SUCCESS('Validation finished. No model was trained (--validate-only).'))
            return

        dataset_sha = file_sha256(dataset_path)
        trained, skipped = [], {}
        for level in options['levels']:
            config = TrainingConfig(
                horizon_days=options['horizon_days'],
                target_recall=options['target_recall'],
                dataset_version=options['dataset_version'],
                interruption_policy=options['interruption_policy'],
                split=options['split'],
                cutoff_date=options['cutoff_date'],
                seed=options['seed'],
                min_students=options['min_students'],
                min_positive_students=options['min_positive_students'],
                min_negative_students=DEFAULTS.min_negative_students,
                min_test_positives=options['min_test_positives'],
                bootstrap_samples=options['bootstrap_samples'],
                allow_strong_predictors=tuple(options['allow_strong_predictor']),
                trained_by=options['trained_by'],
            )
            try:
                model, metadata = train_level(report.levels[level], config, audit_columns)
            except TrainingError as exc:
                skipped[level] = str(exc)
                self.stdout.write(self.style.WARNING(f'{level}: not trained, {exc}'))
                continue

            metadata.update({
                'model_id': new_model_id(level),
                'model_name': f'NextStepGuide dropout early-warning model ({level})',
                'trained_at': datetime.now(timezone.utc).isoformat(),
                'trained_by': options['trained_by'],
                'dataset': {
                    'version': options['dataset_version'],
                    'file_name': dataset_path.name,
                    'sha256': dataset_sha,
                    'rows': report.row_count,
                    'warnings': report.warnings,
                    'ignored_columns': report.ignored_columns,
                },
            })
            saved = registry.save_candidate(model, metadata)
            trained.append(saved['model_id'])
            evaluation = saved['evaluation']
            at = evaluation['at_threshold']
            ci = evaluation['confidence_intervals_95']
            self.stdout.write(self.style.SUCCESS(f'{level}: candidate {saved["model_id"]} ({saved["model_type"]})'))
            self.stdout.write(
                f'    held-out ROC-AUC {evaluation["roc_auc"]} {self._ci(ci, "roc_auc")}, '
                f'PR-AUC {evaluation["pr_auc"]} {self._ci(ci, "pr_auc")} '
                f'(prevalence {evaluation["pr_auc_baseline_prevalence"]}), Brier {evaluation["brier_score"]}'
            )
            self.stdout.write(
                f'    at threshold {at["threshold"]}: recall {at["recall"]} {self._ci(ci, "recall")}, '
                f'precision {at["precision"]} {self._ci(ci, "precision")}, alert rate {at["alert_rate"]}, '
                f'confusion {at["confusion_matrix"]}'
            )
            self.stdout.write(f'    calibration ECE {evaluation["calibration"]["expected_calibration_error"]}')
            self.stdout.write(f'    full report: {registry.artifact_paths(saved["model_id"])[1]}')

        if not trained:
            raise CommandError(
                'No model was trained.\n  - ' + '\n  - '.join(f'{lv}: {why}' for lv, why in skipped.items())
            )
        self.stdout.write(
            'Candidates are NOT used for predictions until reviewed and approved with '
            '`python manage.py approve_dropout_model <model_id>`.'
        )

    @staticmethod
    def _ci(intervals, key):
        if key not in intervals:
            return ''
        return f'[95% CI {intervals[key]["low"]}-{intervals[key]["high"]}]'
