# Dropout early-warning models

NextStepGuide's dropout assessment is **decision support for trained counsellors**. It is
never a basis for excluding, suspending, penalising or denying opportunities to
a student.

## Current status

No approved historical dataset has been supplied, so **no model has been
trained and none is approved**. Every assessment today is a
`PRELIMINARY_HEURISTIC` checklist: warning signs from fixed rules, with no
score, probability or risk category. Rows recorded by the earlier rule scorer
(labelled `synthetic-demo-v1`) were relabelled `legacy-heuristic-rules-v1` by
migration 0004; their old score and band are kept in `assessment_metadata` for
audit only.

## Assessment statuses

| Status | When | Risk estimate | Category |
|---|---|---|---|
| `MODEL_PREDICTION` | An active approval exists for the level and its artifact passes every load check | Calibrated probability of confirmed withdrawal within the model's horizon | `ELEVATED` / `NOT_ELEVATED` against the evaluated threshold |
| `PRELIMINARY_HEURISTIC` | No approved model for the level, and `DROPOUT_HEURISTIC_ENABLED=True` | none | none |
| `UNAVAILABLE` | An approved model fails a load check, or no model and the checklist is disabled | none (nothing is saved) | none |

A model that fails to load is **never** replaced by the checklist. The failure
is logged (without student data) and the counsellor is told no assessment was
produced.

`GET /api/dropout/models/` reports each level's status before any data is
entered. `POST /api/dropout/predict/` returns `assessment_status`,
`education_level`, `prediction_horizon_days`, `risk_probability`,
`risk_category`, `contributing_indicators` (model associations, logistic
regression only), `observed_circumstances` (recorded facts / checklist warning
signs), `recommendations`, `limitations`, `model` (identifier, type, dataset
version, training date, horizon, validation status, metrics with 95% CIs,
limitations), `model_version`, `status_message` and `assessed_at`.
`PATCH /api/dropout/assessments/<id>/` records `counselor_notes` and
`intervention_appropriate`. All dropout endpoints are limited to counsellors
(own roster) and admins.

## Outcome definition and prediction horizon

Each training row is a **snapshot**: indicators as they were known on
`snapshot_date`, and what happened afterwards. The label is derived, never
supplied:

* **Positive (1):** `outcome = WITHDREW` with `outcome_date` within
  `--horizon-days` of the snapshot.
* **Negative (0):** still enrolled through the whole horizon
  (`CONTINUED_ENROLMENT` with `follow_up_end_date` at or after the horizon end),
  `COMPLETED_STAGE`, or a withdrawal/transfer/interruption *after* the horizon.
* **Excluded (counted, not guessed):** `TRANSFERRED` within the horizon (status
  elsewhere unknown); `TEMPORARY_INTERRUPTION` within the horizon unless
  `--interruption-policy positive|negative` is chosen; `CONTINUED_ENROLMENT`
  whose follow-up ends before the horizon (censored).

Decide the horizon (e.g. 180 days, "leaves education within the next two
terms") and the interruption policy with the data owner **before** training.

## Dataset schema

UTF-8 CSV, one row per student snapshot. Header template:
`Backend/data/dropout_training_schema.csv`.

Required columns:

| Column | Meaning |
|---|---|
| `record_id` | Unique row identifier |
| `student_key` | Pseudonymous, stable per student (no names, emails or official IDs). Used only to keep a student's snapshots on one side of the train/test split, never a feature |
| `education_level` | `BASIC`, `JHS`, `SHS` or `TERTIARY` |
| `snapshot_date` | `YYYY-MM-DD` the indicators describe |
| `outcome` | `WITHDREW`, `TEMPORARY_INTERRUPTION`, `TRANSFERRED`, `COMPLETED_STAGE`, `CONTINUED_ENROLMENT` |
| `outcome_date` | Required for every outcome except `CONTINUED_ENROLMENT`; on or after `snapshot_date` |
| `follow_up_end_date` | Last date enrolment status was confirmed; required for `CONTINUED_ENROLMENT` |

Indicator columns are those in `risk/dropout_schema.py` `LEVEL_FIELDS` for the
row's level (blank = missing, imputed), with the ranges and choices in
`FIELD_SPECS`. Booleans accept yes/no/true/false/1/0. Indicators must reflect
what was known **on the snapshot date**, e.g. `attendance_rate` up to that
date, not the term total if the term ended later. `cwa_cgpa` must use one scale
per programme.

Optional audit columns (`region`, `gender`, `school_type`, `location_type`) are
used **only** to report performance across groups (`--audit-columns`), never as
features.

The loader rejects files containing direct identifiers (`name`, `email`,
`phone`, `student_id`, `index_number`, `date_of_birth`, ...). Columns that look
like outcome information (`dropout_*`, `*withdr*`, `at_risk`, `reason`, ...)
are ignored with a warning.

## Validation performed before training

Required columns; valid levels, outcomes, dates (ISO, not in the future,
outcome/follow-up not before the snapshot); numeric ranges and categories;
unique `record_id`; no duplicate snapshot per student/level/date; class balance
and number of independent students per level; per-indicator missingness
(indicators over 60% missing are dropped and recorded). **Any invalid row stops
training**, fix data at the source.

## Training and evaluation procedure

`risk/ml/training.py`, per education level:

1. **Sufficiency** (defaults): ≥200 independent students, ≥50 with a withdrawal
   outcome, ≥50 without; ≥15 withdrawals in the test set. Levels below this are
   skipped with the reason. Models are per level because indicators differ by
   level; a level is never forced.
2. **Split by student**: grouped stratified (~20% of students held out) or
   `--split chronological --cutoff-date` (train on snapshots whose whole
   horizon ends before the cutoff; test on later snapshots of students not in
   training). Student overlap between sets is checked and must be zero.
3. **Leakage screen**: any numeric/boolean indicator that alone reaches
   ROC-AUC ≥ 0.95 on the training set stops training until confirmed
   (`--allow-strong-predictor`).
4. **Models**: Logistic Regression baseline (median/most-frequent imputation
   with missingness indicators, scaling, one-hot encoding with rare categories
   grouped). Histogram gradient boosting is compared only with ≥200 training
   positives, by grouped 5-fold cross-validated PR-AUC, and kept only if
   better by ≥0.02.
5. **Calibration**: Platt scaling fitted on grouped out-of-fold scores.
6. **Threshold**: chosen on out-of-fold *training* predictions as the highest
   probability that still flags `--target-recall` of students who later
   withdrew. Choose the target with the people who will act on alerts,
   weighing missed students against unnecessary (but supportive) follow-ups.
   The old 0.40/0.70 bands are not used.
7. **Held-out test, scored once**: ROC-AUC, PR-AUC (with prevalence baseline),
   Brier score, calibration table and expected calibration error; precision,
   recall, F1, specificity, alert rate, confusion matrix and per-class results
   at the threshold; 95% student-level bootstrap intervals; subgroup metrics
   where a group has ≥50 records and ≥5 withdrawals.

This is **internal validation** only. Before institutional use, validate on a
later period and/or other schools, and check that training students resemble
the students it will be used on.

## Commands

```bash
# 1. Validate only (no model)
python manage.py train_dropout_models data/private/dropout_history.csv \
    --dataset-version 2026-T1-v1 --horizon-days 180 --target-recall 0.8 --validate-only

# 2. Train candidates (not used until approved)
python manage.py train_dropout_models data/private/dropout_history.csv \
    --dataset-version 2026-T1-v1 --horizon-days 180 --target-recall 0.8 \
    --audit-columns region gender --trained-by "Data lead"

# 3. Review <DROPOUT_MODEL_DIR>/<model_id>/metadata.json, then approve
python manage.py approve_dropout_model <model_id> \
    --approved-by-name "Name, role" --notes "What was reviewed and intended use" --confirm-reviewed

python manage.py dropout_model_status
python manage.py revoke_dropout_model <model_id> --reason "..."
```

With no dataset, or insufficient data, the command stops, explains what is
missing and creates nothing.

## Artifact security

Artifacts are joblib pickles, which can execute code when loaded. A model is
loaded only if an **active approval row in the database** names it, the file's
SHA-256 matches both the approval and its metadata, the metadata is complete
and for the same level, and it was trained with the installed scikit-learn
major.minor version. Keep `DROPOUT_MODEL_DIR` outside any served directory,
writable only by the deployment user, and out of git (it is in `.gitignore`).
Approvals cannot be created or edited in Django admin.

## Preparing and supplying historical records securely

1. Obtain written approval from the data owner (school/institution) for this
   purpose, and comply with Ghana's Data Protection Act, 2012 (Act 843),
   including the lawful basis, purpose limitation and retention.
2. Extract only the columns above. Replace student identifiers with a
   pseudonymous `student_key` (e.g. a keyed hash held by the data owner); never
   include names, contact details, official IDs or dates of birth.
3. Record each outcome from official enrolment records, with dates.
   Distinguish withdrawal, temporary interruption, transfer and completion.
4. Transfer the file encrypted. Store it under `Backend/data/private/`
   (git-ignored) or another access-controlled location, on an encrypted disk.
5. Agree a `--dataset-version` label and keep a record of how the extract was
   produced. Delete the file when the retention period ends.
6. Do not include protected characteristics as features. Supply them only as
   audit columns if lawful and agreed, to check performance across groups.
