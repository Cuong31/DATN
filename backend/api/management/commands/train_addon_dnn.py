from django.core.management.base import BaseCommand
from django.conf import settings
import os

from ml.train import train_and_export


class Command(BaseCommand):
    help = "Train DNN encoder for add-on recommendation and export artifacts."

    def add_arguments(self, parser):
        parser.add_argument("--epochs", type=int, default=20)
        parser.add_argument("--batch-size", type=int, default=32)
        parser.add_argument("--k-values", type=str, default="4,5,6")
        parser.add_argument("--records-limit", type=int, default=2000)

    def handle(self, *args, **options):
        base_dir = getattr(settings, "BASE_DIR", os.getcwd())
        artifact_dir = os.path.join(base_dir, "ml", "artifacts")
        k_values = tuple(int(x) for x in options["k_values"].split(",") if x.strip().isdigit())
        result = train_and_export(
            artifact_dir,
            epochs=options["epochs"],
            batch_size=options["batch_size"],
            k_values=k_values or (4, 5, 6),
            records_limit=options["records_limit"],
        )
        self.stdout.write(
            self.style.SUCCESS(
                f"Exported artifacts to {result['output_dir']} "
                f"(records={result['records']}, clusters={result['clusters']}, silhouette={result.get('silhouette')})"
            )
        )

