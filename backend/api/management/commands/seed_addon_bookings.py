import random
from datetime import datetime, timedelta

from django.core.management.base import BaseCommand
from django.utils import timezone
from django.contrib.auth.models import User

from api.models import Booking, RoomType, Addon, BookingAddon, RoomTypeAddon


class Command(BaseCommand):
    help = "Seed bookings with random add-on selections."

    def add_arguments(self, parser):
        parser.add_argument("--count", type=int, default=100)
        parser.add_argument("--start", type=str, default="2024-01-01")
        parser.add_argument("--end", type=str, default="2025-12-31")

    def handle(self, *args, **options):
        count = options["count"]
        start_date = datetime.fromisoformat(options["start"]).date()
        end_date = datetime.fromisoformat(options["end"]).date()

        room_types = list(RoomType.objects.all())
        if not room_types:
            self.stdout.write(self.style.ERROR("No room types found. Seed rooms first."))
            return

        addons = list(Addon.objects.filter(is_active=True))
        if not addons:
            addons = [
                Addon.objects.create(name="Bữa sáng", type="meal", pricing_model="once", price=150000, currency="VND"),
                Addon.objects.create(name="Giường phụ", type="comfort", pricing_model="once", price=300000, currency="VND"),
                Addon.objects.create(name="Đưa đón sân bay", type="transport", pricing_model="once", price=400000, currency="VND"),
                Addon.objects.create(name="Trả phòng muộn", type="time", pricing_model="once", price=200000, currency="VND"),
                Addon.objects.create(name="Spa thư giãn", type="wellness", pricing_model="once", price=350000, currency="VND"),
            ]

        # Ensure room type mappings exist
        for rt in room_types:
            for addon in addons:
                RoomTypeAddon.objects.get_or_create(
                    room_type=rt,
                    addon=addon,
                    defaults={"inventory_type": "unlimited", "is_active": True},
                )

        users = list(User.objects.all())
        created = 0
        for _ in range(count):
            rt = random.choice(room_types)
            user = random.choice(users) if users else None
            days_range = (end_date - start_date).days
            check_in = start_date + timedelta(days=random.randint(0, max(days_range, 1)))
            stay_len = random.randint(1, 5)
            check_out = check_in + timedelta(days=stay_len)

            base_price = rt.base_price or 0
            total_price = base_price * stay_len

            booking = Booking.objects.create(
                user=user,
                room_type=rt,
                room=None,
                guest_full_name=(user.get_full_name() if user else "Guest") or "Guest",
                guest_email=(user.email if user else "guest@example.com"),
                guest_phone="0123456789",
                num_adults=random.randint(1, max(rt.max_adults or 1, 1)),
                num_children=random.randint(0, max(rt.max_children or 0, 0)),
                check_in_date=check_in,
                check_out_date=check_out,
                night_count=stay_len,
                special_request=None,
                total_price=total_price,
                currency=rt.currency or "VND",
                status=random.choice(["confirmed", "completed"]),
                created_at=timezone.now(),
            )

            addon_count = random.randint(0, 5)
            selected = random.sample(addons, k=min(addon_count, len(addons)))
            addon_total = 0
            for addon in selected:
                qty = random.randint(1, 2)
                amount = addon.price * qty
                BookingAddon.objects.create(
                    booking=booking,
                    addon=addon,
                    qty=qty,
                    unit_price=addon.price,
                    amount=amount,
                )
                addon_total += amount

            if addon_total:
                booking.total_price = total_price + addon_total
                booking.save(update_fields=["total_price"])

            created += 1

        self.stdout.write(self.style.SUCCESS(f"Created {created} bookings with add-ons."))

