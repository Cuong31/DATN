import random
import uuid
from datetime import datetime, timedelta
from decimal import Decimal

from django.contrib.auth.models import User
from django.core.management.base import BaseCommand
from django.utils import timezone

from api.models import (
    Addon,
    AddonEvent,
    Booking,
    BookingAddon,
    BookingSession,
    Room,
    RoomType,
    RoomTypeAddon,
)


VI_LAST_NAMES = [
    "Nguyen",
    "Tran",
    "Le",
    "Pham",
    "Hoang",
    "Phan",
    "Vu",
    "Dang",
    "Bui",
    "Do",
    "Ngo",
    "Duong",
    "Ly",
]

VI_MIDDLE_NAMES = [
    "Van",
    "Thi",
    "Huu",
    "Duc",
    "Minh",
    "Quoc",
    "Ngoc",
    "Thanh",
    "Anh",
]

VI_FIRST_NAMES = [
    "An",
    "Bao",
    "Binh",
    "Chi",
    "Dung",
    "Giang",
    "Ha",
    "Hien",
    "Hoa",
    "Hung",
    "Khanh",
    "Khoa",
    "Lam",
    "Linh",
    "Long",
    "Mai",
    "Nam",
    "Nga",
    "Nhi",
    "Phat",
    "Phuong",
    "Quan",
    "Quynh",
    "Son",
    "Tam",
    "Thao",
    "Thien",
    "Trang",
    "Tuan",
    "Viet",
]


def random_name():
    return f"{random.choice(VI_LAST_NAMES)} {random.choice(VI_MIDDLE_NAMES)} {random.choice(VI_FIRST_NAMES)}"


def to_username(full_name, suffix):
    base = "".join(ch for ch in full_name.lower().replace(" ", "") if ch.isalnum())
    return f"{base[:20]}{suffix}"


def random_phone():
    return "0" + random.choice(["3", "5", "7", "8", "9"]) + "".join(str(random.randint(0, 9)) for _ in range(8))


class Command(BaseCommand):
    help = "Seed Vietnamese bookings + addon interactions for DNN clustering training."

    def add_arguments(self, parser):
        parser.add_argument("--count", type=int, default=2000)
        parser.add_argument("--start", type=str, default="2024-01-01")
        parser.add_argument("--end", type=str, default="2026-03-31")
        parser.add_argument("--target-users", type=int, default=40)
        parser.add_argument("--seed", type=int, default=20260304)

    def handle(self, *args, **options):
        count = int(options["count"])
        start_date = datetime.fromisoformat(options["start"]).date()
        end_date = datetime.fromisoformat(options["end"]).date()
        target_users = max(5, int(options["target_users"]))
        random.seed(int(options["seed"]))

        room_types = list(RoomType.objects.all())
        if not room_types:
            self.stdout.write(self.style.ERROR("No room types found."))
            return

        # Ensure base add-ons exist
        base_addons = [
            ("Bua sang buffet", "meal", 180000),
            ("Don tien san bay", "transport", 320000),
            ("Spa thu gian", "wellness", 450000),
            ("Giat ui nhanh", "laundry", 120000),
            ("Late check-out", "time", 220000),
            ("Don phong uu tien", "service", 150000),
            ("Nâng cấp phòng", "upgrade", 500000),
            ("Set dinner", "meal", 390000),
            ("Xe dua don noi thanh", "transport", 250000),
            ("Trang tri sinh nhat", "experience", 280000),
        ]
        addons = []
        for name, addon_type, price in base_addons:
            addon, _ = Addon.objects.get_or_create(
                name=name,
                defaults={
                    "type": addon_type,
                    "pricing_model": "once",
                    "price": price,
                    "currency": "VND",
                    "is_active": True,
                },
            )
            if not addon.is_active:
                addon.is_active = True
                addon.save(update_fields=["is_active"])
            addons.append(addon)

        # Ensure room type -> add-on mappings
        for rt in room_types:
            for addon in addons:
                RoomTypeAddon.objects.get_or_create(
                    room_type=rt,
                    addon=addon,
                    defaults={"is_active": True, "inventory_type": "unlimited"},
                )

        # Build target users (for personalized recommendation)
        users = []
        for idx in range(target_users):
            full_name = random_name()
            username = to_username(full_name, idx + 1)
            email = f"{username}@hotel-romania.vn"
            user, created = User.objects.get_or_create(
                username=username,
                defaults={
                    "email": email,
                    "first_name": full_name.split(" ")[-1],
                    "last_name": " ".join(full_name.split(" ")[:-1]),
                },
            )
            if created or not user.email:
                user.email = email
                user.save(update_fields=["email"])
            users.append((user, full_name))

        total_created = 0
        days_range = max((end_date - start_date).days, 1)
        room_by_type = {
            rt.room_type_id: list(Room.objects.filter(room_type=rt, status="available"))
            for rt in room_types
        }

        for i in range(count):
            rt = random.choice(room_types)
            room_candidates = room_by_type.get(rt.room_type_id) or []
            room = random.choice(room_candidates) if room_candidates and random.random() < 0.35 else None

            user, full_name = random.choice(users)
            check_in = start_date + timedelta(days=random.randint(0, days_range))
            stay_len = random.randint(1, 4)
            check_out = check_in + timedelta(days=stay_len)
            if check_out > end_date:
                check_out = end_date
                stay_len = max(1, (check_out - check_in).days)

            max_adults = max(int(rt.max_adults or 1), 1)
            max_children = max(int(rt.max_children or 0), 0)
            num_adults = random.randint(1, max_adults)
            num_children = random.randint(0, max_children)

            status = random.choices(
                ["completed", "confirmed", "checked_in", "cancelled", "pending"],
                weights=[0.45, 0.28, 0.15, 0.08, 0.04],
                k=1,
            )[0]

            mapped_addons = [
                m.addon
                for m in RoomTypeAddon.objects.select_related("addon")
                .filter(room_type=rt, is_active=True, addon__is_active=True)
            ]
            if not mapped_addons:
                mapped_addons = addons
            selected_count = random.randint(1, min(4, len(mapped_addons)))
            selected_addons = random.sample(mapped_addons, selected_count)

            booking = Booking.objects.create(
                user=user,
                room_type=rt,
                room=room,
                guest_full_name=full_name,
                guest_email=user.email,
                guest_phone=random_phone(),
                num_adults=num_adults,
                num_children=num_children,
                check_in_date=check_in,
                check_out_date=check_out,
                night_count=stay_len,
                special_request="Khach uu tien phong yen tinh, view dep.",
                total_price=Decimal(rt.base_price or 0) * stay_len,
                currency=rt.currency or "VND",
                status=status,
            )

            addon_total = Decimal("0")
            for addon in selected_addons:
                qty = random.randint(1, 2)
                amount = Decimal(addon.price or 0) * qty
                BookingAddon.objects.create(
                    booking=booking,
                    addon=addon,
                    qty=qty,
                    unit_price=addon.price,
                    amount=amount,
                )
                addon_total += amount
            if addon_total:
                booking.total_price = Decimal(booking.total_price) + addon_total
                booking.save(update_fields=["total_price"])

            session_status = "confirmed" if status in ["completed", "confirmed", "checked_in"] else random.choice(["cancelled", "expired"])
            session = BookingSession.objects.create(
                session_id=uuid.uuid4(),
                user=user,
                room_type=rt,
                room=room,
                check_in_date=check_in,
                check_out_date=check_out,
                num_adults=num_adults,
                num_children=num_children,
                status=session_status,
                expires_at=timezone.now() + timedelta(days=7),
            )

            event_time = timezone.make_aware(
                datetime.combine(check_in, datetime.min.time()) - timedelta(days=random.randint(2, 30))
            )

            for addon in random.sample(mapped_addons, k=min(2, len(mapped_addons))):
                ev = AddonEvent.objects.create(
                    session=session,
                    user=user,
                    addon=addon,
                    event_type="addon_view",
                    room_type=rt,
                    room=room,
                    check_in_date=check_in,
                    check_out_date=check_out,
                    num_adults=num_adults,
                    num_children=num_children,
                    payload={"source": "seed_dnn"},
                )
                AddonEvent.objects.filter(pk=ev.pk).update(created_at=event_time)
                event_time += timedelta(minutes=random.randint(3, 15))

            for addon in selected_addons:
                ev = AddonEvent.objects.create(
                    session=session,
                    user=user,
                    addon=addon,
                    event_type="addon_select",
                    room_type=rt,
                    room=room,
                    check_in_date=check_in,
                    check_out_date=check_out,
                    num_adults=num_adults,
                    num_children=num_children,
                    payload={"source": "seed_dnn"},
                )
                AddonEvent.objects.filter(pk=ev.pk).update(created_at=event_time)
                event_time += timedelta(minutes=random.randint(3, 15))

            if session_status == "confirmed":
                ev = AddonEvent.objects.create(
                    session=session,
                    user=user,
                    addon=None,
                    event_type="booking_confirm",
                    room_type=rt,
                    room=room,
                    check_in_date=check_in,
                    check_out_date=check_out,
                    num_adults=num_adults,
                    num_children=num_children,
                    payload={"booking_id": booking.booking_id},
                )
                AddonEvent.objects.filter(pk=ev.pk).update(created_at=event_time)

            created_at = timezone.make_aware(
                datetime.combine(check_in, datetime.min.time()) - timedelta(days=random.randint(5, 60))
            )
            Booking.objects.filter(pk=booking.booking_id).update(created_at=created_at)
            BookingSession.objects.filter(pk=session.session_id).update(created_at=created_at, updated_at=created_at)

            total_created += 1
            if total_created % 250 == 0:
                self.stdout.write(f"Created {total_created}/{count} bookings...")

        self.stdout.write(
            self.style.SUCCESS(
                f"Done: created {total_created} bookings with Vietnamese guest names, add-ons, and session events."
            )
        )
