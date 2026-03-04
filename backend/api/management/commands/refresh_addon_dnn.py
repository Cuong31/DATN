from datetime import timedelta
from pathlib import Path

from django.conf import settings
from django.core.management import call_command
from django.core.management.base import BaseCommand
from django.utils import timezone

from api.models import AddonRecommendationCache


class Command(BaseCommand):
    help = "Weekly pipeline: optional seed + train DNN addon model + clear stale recommendation cache."

    def add_arguments(self, parser):
        parser.add_argument("--seed-count", type=int, default=0)
        parser.add_argument("--seed-days-back", type=int, default=30)
        parser.add_argument("--seed-target-users", type=int, default=20)
        parser.add_argument("--epochs", type=int, default=20)
        parser.add_argument("--batch-size", type=int, default=64)
        parser.add_argument("--k-values", type=str, default="4,5,6")
        parser.add_argument("--records-limit", type=int, default=2000)

    def handle(self, *args, **options):
        seed_count = max(0, int(options["seed_count"]))
        seed_days_back = max(1, int(options["seed_days_back"]))
        seed_target_users = max(5, int(options["seed_target_users"]))

        if seed_count > 0:
            end_date = timezone.now().date()
            start_date = end_date - timedelta(days=seed_days_back)
            self.stdout.write(
                f"[1/3] Seeding {seed_count} new bookings from {start_date} to {end_date}..."
            )
            call_command(
                "seed_vn_dnn_bookings",
                count=seed_count,
                start=start_date.isoformat(),
                end=end_date.isoformat(),
                target_users=seed_target_users,
            )
        else:
            self.stdout.write("[1/3] Skip seeding (seed-count=0).")

        self.stdout.write("[2/3] Training DNN addon model...")
        call_command(
            "train_addon_dnn",
            epochs=int(options["epochs"]),
            batch_size=int(options["batch_size"]),
            k_values=options["k_values"],
            records_limit=int(options["records_limit"]),
        )

        self.stdout.write("[3/3] Clearing recommendation cache...")
        deleted = AddonRecommendationCache.objects.all().delete()[0]

        model_version = "unknown"
        version_path = Path(settings.BASE_DIR) / "ml" / "artifacts" / "model_version.txt"
        if version_path.exists():
            model_version = version_path.read_text(encoding="utf-8").strip() or "unknown"

        self.stdout.write(
            self.style.SUCCESS(
                f"Refresh done. model_version={model_version}, cache_rows_deleted={deleted}"
            )
        )
