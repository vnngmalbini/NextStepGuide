"""Show trained dropout model artifacts and which (if any) are approved."""

from django.core.management.base import BaseCommand

from risk.dropout_schema import EDUCATION_LEVELS
from risk.ml import registry
from risk.models import DropoutModelApproval


class Command(BaseCommand):
    help = 'List dropout model candidates and approvals, and what each education level will use.'

    def handle(self, *args, **options):
        directory = registry.model_dir()
        self.stdout.write(f'Model directory: {directory}')
        artifacts = sorted(p.name for p in directory.iterdir() if p.is_dir()) if directory.exists() else []
        if not artifacts:
            self.stdout.write('  No trained models.')
        approvals = {a.model_id: a for a in DropoutModelApproval.objects.all()}
        for model_id in artifacts:
            try:
                metadata = registry.read_metadata(model_id)
                evaluation = metadata['evaluation']
                detail = (f'{metadata["education_level"]}, {metadata["model_type"]}, dataset '
                          f'{metadata["dataset"].get("version")}, ROC-AUC {evaluation.get("roc_auc")}, '
                          f'PR-AUC {evaluation.get("pr_auc")}')
            except registry.ModelLoadError as exc:
                detail = f'unreadable ({exc})'
            approval = approvals.get(model_id)
            state = 'candidate' if approval is None else ('APPROVED' if approval.is_active else 'revoked')
            self.stdout.write(f'  {model_id}: {state}, {detail}')

        self.stdout.write('Per level:')
        for level in EDUCATION_LEVELS:
            try:
                _, metadata, _ = registry.load_approved_model(level)
                self.stdout.write(f'  {level}: approved model {metadata["model_id"]}')
            except registry.NoApprovedModel:
                self.stdout.write(f'  {level}: no approved model (preliminary checklist if enabled)')
            except registry.ModelLoadError as exc:
                self.stdout.write(self.style.ERROR(f'  {level}: approved model cannot load, {exc}'))
