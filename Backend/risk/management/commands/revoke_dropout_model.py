"""Stop an approved dropout model from serving predictions."""

from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone

from risk.ml import registry
from risk.models import DropoutModelApproval


class Command(BaseCommand):
    help = 'Revoke the approval of a dropout model.'

    def add_arguments(self, parser):
        parser.add_argument('model_id')
        parser.add_argument('--reason', required=True)

    def handle(self, *args, model_id, reason, **options):
        approval = DropoutModelApproval.objects.filter(model_id=model_id, is_active=True).first()
        if approval is None:
            raise CommandError(f'{model_id} has no active approval.')
        approval.is_active = False
        approval.revoked_at = timezone.now()
        approval.revocation_reason = reason.strip()
        approval.save(update_fields=['is_active', 'revoked_at', 'revocation_reason'])
        registry.clear_cache()
        self.stdout.write(self.style.SUCCESS(
            f'{model_id} revoked. {approval.education_level} assessments no longer use a model.'
        ))
