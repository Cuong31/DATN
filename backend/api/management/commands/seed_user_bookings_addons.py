import random
from datetime import datetime, timedelta

from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from django.utils import timezone
from django.db import models

from api.models import Booking, RoomType, Addon, BookingAddon, RoomTypeAddon


class Command(BaseCommand):
    help = "Seed bookings with add-ons for a specific user."

    def add_arguments(self, parser):
        parser.add_argument("--email", type=str, required=True)
        parser.add_argument("--count", type=int, default=20)
        parser.add_argument("--start", type=str, default="2025-01-01")
        parser.add_argument("--end", type=str, default="2025-12-31")
        parser.add_argument("--min-addons", type=int, default=1)
        parser.add_argument("--max-addons", type=int, default=3)
        parser.add_argument("--max-addon-dup", type=int, default=5)
        parser.add_argument("--reset", action="store_true", default=False)

    def handle(self, *args, **options):
        email = options["email"]
        count = options["count"]
        start_date = datetime.fromisoformat(options["start"]).date()
        end_date = datetime.fromisoformat(options["end"]).date()
        min_addons = options["min_addons"]
        max_addons = options["max_addons"]
        max_dup = options["max_addon_dup"]

        room_types = list(RoomType.objects.all())
        if not room_types:
            self.stdout.write(self.style.ERROR("No room types found. Seed rooms first."))
            return

        user, _ = User.objects.get_or_create(username=email, defaults={"email": email})
        if not user.email:
            user.email = email
            user.save(update_fields=["email"])

        addons = list(Addon.objects.filter(is_active=True))
        if not addons:
            addons = [
                Addon.objects.create(name="Bữa sáng", type="meal", pricing_model="once", price=150000, currency="VND"),
                Addon.objects.create(name="Giường phụ", type="comfort", pricing_model="once", price=300000, currency="VND"),
                Addon.objects.create(name="Đưa đón sân bay", type="transport", pricing_model="once", price=400000, currency="VND"),
                Addon.objects.create(name="Trả phòng muộn", type="time", pricing_model="once", price=200000, currency="VND"),
                Addon.objects.create(name="Spa thư giãn", type="wellness", pricing_model="once", price=350000, currency="VND"),
            ]

        existing_bookings = Booking.objects.filter(
            user=user,
            check_in_date__gte=start_date,
            check_in_date__lte=end_date,
        )
        if options["reset"]:
            existing_bookings.delete()
            existing_bookings = Booking.objects.none()

        existing_count = existing_bookings.count()
        to_create = max(count - existing_count, 0)
        if to_create <= 0:
            self.stdout.write(self.style.SUCCESS("No new bookings needed."))
            return

        addon_usage = {addon.id: 0 for addon in addons}
        existing_addon_counts = (
            BookingAddon.objects
            .filter(booking__in=existing_bookings)
            .values("addon_id")
            .annotate(total=models.Count("id"))
        )
        for row in existing_addon_counts:
            if row["addon_id"] in addon_usage:
                addon_usage[row["addon_id"]] = row["total"] or 0

        def add_extra_addon():
            idx = Addon.objects.count() + 1
            addon = Addon.objects.create(
                name=f"Tiện ích bổ sung {idx}",
                type="misc",
                pricing_model="once",
                price=100000 + idx * 10000,
                currency="VND",
            )
            addons.append(addon)
            addon_usage[addon.id] = 0
            for rt in room_types:
                RoomTypeAddon.objects.get_or_create(
                    room_type=rt,
                    addon=addon,
                    defaults={"inventory_type": "unlimited", "is_active": True},
                )

        # Ensure we have enough capacity for the remaining minimum
        min_total = to_create * min_addons
        while len(addons) * max_dup - sum(addon_usage.values()) < min_total:
            add_extra_addon()

        # Ensure room type mappings exist
        for rt in room_types:
            for addon in addons:
                RoomTypeAddon.objects.get_or_create(
                    room_type=rt,
                    addon=addon,
                    defaults={"inventory_type": "unlimited", "is_active": True},
                )

        created_bookings = 0

        for _ in range(to_create):
            rt = random.choice(room_types)
            days_range = (end_date - start_date).days
            check_in = start_date + timedelta(days=random.randint(0, max(days_range, 1)))
            stay_len = random.randint(1, 5)
            check_out = check_in + timedelta(days=stay_len)
            total_price = (rt.base_price or 0) * stay_len

            booking = Booking.objects.create(
                user=user,
                room_type=rt,
                room=None,
                guest_full_name=user.get_full_name() or user.username,
                guest_email=user.email,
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

            remaining_bookings = to_create - created_bookings
            remaining_capacity = sum(max_dup - addon_usage[a.id] for a in addons)
            min_capacity_after = (remaining_bookings - 1) * min_addons
            available_addons = [a for a in addons if addon_usage[a.id] < max_dup]
            if not available_addons:
                add_extra_addon()
                available_addons = [a for a in addons if addon_usage[a.id] < max_dup]

            max_possible = min(max_addons, len(available_addons))
            max_pick_allowed = min(max_possible, max(remaining_capacity - min_capacity_after, 0))
            min_pick = min_addons if max_pick_allowed >= min_addons else max_pick_allowed
            if max_pick_allowed < min_addons:
                add_extra_addon()
                available_addons = [a for a in addons if addon_usage[a.id] < max_dup]
                max_possible = min(max_addons, len(available_addons))
                remaining_capacity = sum(max_dup - addon_usage[a.id] for a in addons)
                max_pick_allowed = min(max_possible, max(remaining_capacity - min_capacity_after, 0))
                min_pick = min_addons if max_pick_allowed >= min_addons else max_pick_allowed

            pick_count = random.randint(min_pick, max_pick_allowed) if max_pick_allowed > 0 else 0
            selected = random.sample(available_addons, k=pick_count)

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
                addon_usage[addon.id] += 1
                addon_total += amount

            if addon_total:
                booking.total_price = total_price + addon_total
                booking.save(update_fields=["total_price"])

            created_bookings += 1

        self.stdout.write(
            self.style.SUCCESS(
                f"Created {created_bookings} bookings for {email} with add-ons."
            )
        )

