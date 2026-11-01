"""Approve a reviewed candidate model so it may serve predictions.

    python manage.py approve_dropout_model dropout-shs-20270115T101500Z \\
        --approved-by-name "Head of Counselling" --notes "Reviewed evaluation report ..." --confirm-reviewed

Approval records the artifact's SHA-256 in the database. Any later change to
the file stops it from loading. Approving a model replaces (deactivates) the
previously approved model for the same level.
"""

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from risk.ml import registry
from risk.ml.training import file_sha256
from risk.models import DropoutModelApproval

MIN_NOTES_LENGTH = 30


class Command(BaseCommand):
    help = 'Approve a reviewed candidate dropout model for use in counsellor assessments.'

    def add_arguments(self, parser):
        parser.add_argument('model_id')
        parser.add_argument('--approved-by-name', required=True, help='Name and role of the approver.')
        parser.add_argument('--notes', required=True,
                            help='What was reviewed (evaluation, calibration, subgroup results, limitations) '
                                 'and the intended use.')
        parser.add_argument('--confirm-reviewed', action='store_true',
                            help='Confirm the evaluation report and limitations were reviewed.')

    def handle(self, *args, model_id, approved_by_name, notes, confirm_reviewed, **options):
        if not confirm_reviewed:
            raise CommandError('Review the evaluation report first, then re-run with --confirm-reviewed.')
        if len(notes.strip()) < MIN_NOTES_LENGTH:
            raise CommandError(f'--notes must describe the review (at least {MIN_NOTES_LENGTH} characters).')
        if DropoutModelApproval.objects.filter(model_id=model_id).exists():
            raise CommandError(f'{model_id} already has an approval record.')

        try:
            metadata = registry.read_metadata(model_id)
        except registry.ModelLoadError as exc:
            raise CommandError(str(exc))
        model_path, _ = registry.artifact_paths(model_id)
        if not model_path.exists():
            raise CommandError('The model file is missing.')
        sha = file_sha256(model_path)
        if sha != metadata['artifact_sha256']:
            raise CommandError('The model file does not match the hash recorded at training; it will not be approved.')
        evaluation = metadata.get('evaluation') or {}
        if 'roc_auc' not in evaluation or 'at_threshold' not in evaluation:
            raise CommandError('The metadata has no held-out evaluation; only evaluated models can be approved.')

        level = metadata['education_level']
        with transaction.atomic():
            for previous in DropoutModelApproval.objects.select_for_update().filter(
                education_level=level, is_active=True,
            ):
                previous.is_active = False
                previous.revoked_at = timezone.now()
                previous.revocation_reason = f'Superseded by {model_id}.'
                previous.save(update_fields=['is_active', 'revoked_at', 'revocation_reason'])
            DropoutModelApproval.objects.create(
                model_id=model_id,
                education_level=level,
                artifact_sha256=sha,
                approved_by_name=approved_by_name.strip(),
                review_notes=notes.strip(),
            )
        registry.clear_cache()
        try:
            registry.load_approved_model(level)
        except registry.ModelLoadError as exc:
            raise CommandError(f'Approved, but the model cannot be loaded in this environment: {exc}')
        self.stdout.write(self.style.SUCCESS(f'{model_id} approved for {level} assessments.'))
