from decimal import Decimal

from django.core.management.base import BaseCommand

from api.models import RoomType, SeasonalPricing


class Command(BaseCommand):
    help = "Apply a global room price discount across room types and seasonal pricing."

    def add_arguments(self, parser):
        parser.add_argument("--discount-vnd", type=int, default=200000)
        parser.add_argument("--usd-rate", type=int, default=25000)
        parser.add_argument("--dry-run", action="store_true", default=False)

    def handle(self, *args, **options):
        discount_vnd = Decimal(str(options["discount_vnd"]))
        usd_rate = Decimal(str(options["usd_rate"]))
        dry_run = options["dry_run"]

        room_types = RoomType.objects.all()
        updated_rooms = 0
        for rt in room_types:
            currency = (rt.currency or "USD").upper()
            discount = discount_vnd if currency == "VND" else (discount_vnd / usd_rate)
            new_price = max(Decimal(rt.base_price or 0) - discount, Decimal("0"))
            if rt.base_price != new_price:
                if not dry_run:
                    rt.base_price = new_price
                    rt.save(update_fields=["base_price"])
                updated_rooms += 1

        seasonal_prices = SeasonalPricing.objects.exclude(price_override__isnull=True)
        updated_seasonal = 0
        for sp in seasonal_prices:
            currency = (sp.room_type.currency or "USD").upper() if sp.room_type_id else "USD"
            discount = discount_vnd if currency == "VND" else (discount_vnd / usd_rate)
            new_price = max(Decimal(sp.price_override or 0) - discount, Decimal("0"))
            if sp.price_override != new_price:
                if not dry_run:
                    sp.price_override = new_price
                    sp.save(update_fields=["price_override"])
                updated_seasonal += 1

        mode = "DRY RUN" if dry_run else "APPLIED"
        self.stdout.write(
            self.style.SUCCESS(
                f"{mode}: Updated room_types={updated_rooms}, seasonal_overrides={updated_seasonal}"
            )
        )

