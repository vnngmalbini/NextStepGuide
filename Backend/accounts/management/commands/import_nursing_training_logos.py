import json
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import connection, transaction

from accounts.models import Institution, normalize_institution_name


class Command(BaseCommand):
    help = "Import reviewed institution logos, defaulting to the nursing and midwifery collection."

    def add_arguments(self, parser):
        parser.add_argument("--apply", action="store_true", help="Write the changes to the database.")
        parser.add_argument("--manifest", type=Path, help="Use a reviewed institution logo manifest.")

    def handle(self, *args, **options):
        base = Path(settings.BASE_DIR)
        manifest = options["manifest"] or base / "data/nursing_training_logos.json"
        entries = json.loads(manifest.read_text(encoding="utf-8"))
        public = base.parent / "Frontend/public"
        for entry in entries:
            if (
                entry["logo_url"]
                and "hosted_url" not in entry
                and not (public / entry["logo_url"].lstrip("/")).is_file()
            ):
                raise CommandError(f'Missing logo file: {entry["logo_url"]}')

        apply = options["apply"]
        with transaction.atomic():
            if apply and connection.vendor == "postgresql":
                # Institution names are non-unique. Serialize creation against other writes.
                with connection.cursor() as cursor:
                    cursor.execute('LOCK TABLE "institutions" IN SHARE ROW EXCLUSIVE MODE')

            by_name = {}
            for institution in Institution.objects.only("name", "type", "region", "logo_url"):
                by_name.setdefault(normalize_institution_name(institution.name), []).append(institution)

            new = []
            changed = []
            assigned = {}
            existing_changes = 0
            for entry in entries:
                matches = [
                    institution
                    for name in {normalize_institution_name(name) for name in [entry["name"], *entry["aliases"]]}
                    for institution in by_name.get(name, ())
                    if (not entry.get("match_type") or institution.type == entry["match_type"])
                    and ("match_region" not in entry or institution.region == entry["match_region"])
                ]
                logo_url = entry.get("hosted_url", entry["logo_url"])
                created = not matches
                if not matches:
                    institution = Institution(
                        name=entry["name"],
                        type=entry["type"],
                        region=entry["region"],
                        location=entry.get("location", ""),
                    )
                    new.append(institution)
                    matches = [institution]

                for institution in matches:
                    if not logo_url and not created:
                        continue
                    logo_url = logo_url or ""
                    previous = assigned.setdefault(institution.pk, logo_url)
                    if previous != logo_url:
                        raise CommandError(f"Conflicting logos for {institution.name}")
                    if institution.logo_url != logo_url:
                        institution.logo_url = logo_url
                        changed.append(institution)
                        existing_changes += not created

            if apply:
                Institution.objects.bulk_create(new)
                Institution.objects.bulk_update(changed, ["logo_url"])
                actual = dict(
                    Institution.objects.filter(pk__in=assigned).values_list("pk", "logo_url")
                )
                if actual != assigned:
                    raise CommandError("Database verification failed. Changes rolled back.")

        mode = "Applied" if apply else "Preview"
        new_label = "institutions added" if apply else "institutions to add"
        self.stdout.write(
            f"{mode}: {len(new)} {new_label}, {existing_changes} existing records with "
            f"logo changes, {sum(bool(url) for url in assigned.values())} records covered by logos."
        )
