"""
Seed 300 bookings between 2024-2026 with random Vietnamese guest names.
Some bookings include extra amenities info in special_request, some do not.
"""

import os
import random
from datetime import date, datetime, timedelta
from decimal import Decimal

import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "hotel_backend.settings")
django.setup()

from api.models import Amenity, Booking, Room, RoomType  # noqa: E402
from django.utils import timezone  # noqa: E402


VI_LAST_NAMES = [
    "Nguyen",
    "Tran",
    "Le",
    "Pham",
    "Hoang",
    "Phan",
    "Vu",
    "Vo",
    "Dang",
    "Bui",
    "Do",
    "Ho",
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
    "Quang",
    "Thanh",
    "Ngoc",
    "Thu",
    "Anh",
    "Gia",
]

VI_FIRST_NAMES = [
    "An",
    "Binh",
    "Chi",
    "Dung",
    "Duong",
    "Giang",
    "Ha",
    "Hai",
    "Hanh",
    "Hien",
    "Hoa",
    "Hong",
    "Huy",
    "Khanh",
    "Khoa",
    "Lam",
    "Linh",
    "Loan",
    "Long",
    "Mai",
    "Nam",
    "Nga",
    "Ngan",
    "Nhan",
    "Phat",
    "Phuong",
    "Quyen",
    "Son",
    "Tam",
    "Thao",
    "Thien",
    "Thinh",
    "Thuy",
    "Trang",
    "Tuan",
    "Tung",
    "Vy",
]


def random_name() -> str:
    last = random.choice(VI_LAST_NAMES)
    middle = random.choice(VI_MIDDLE_NAMES)
    first = random.choice(VI_FIRST_NAMES)
    return f"{last} {middle} {first}"


def random_phone() -> str:
    return "09" + "".join(str(random.randint(0, 9)) for _ in range(8))


def random_email(full_name: str) -> str:
    base = (
        full_name.lower()
        .replace(" ", "")
        .replace("đ", "d")
        .replace("ơ", "o")
        .replace("ư", "u")
        .replace("ă", "a")
        .replace("â", "a")
        .replace("ê", "e")
        .replace("ô", "o")
        .replace("á", "a")
        .replace("à", "a")
        .replace("ả", "a")
        .replace("ã", "a")
        .replace("ạ", "a")
        .replace("é", "e")
        .replace("è", "e")
        .replace("ẻ", "e")
        .replace("ẽ", "e")
        .replace("ẹ", "e")
        .replace("í", "i")
        .replace("ì", "i")
        .replace("ỉ", "i")
        .replace("ĩ", "i")
        .replace("ị", "i")
        .replace("ó", "o")
        .replace("ò", "o")
        .replace("ỏ", "o")
        .replace("õ", "o")
        .replace("ọ", "o")
        .replace("ú", "u")
        .replace("ù", "u")
        .replace("ủ", "u")
        .replace("ũ", "u")
        .replace("ụ", "u")
        .replace("ý", "y")
        .replace("ỳ", "y")
        .replace("ỷ", "y")
        .replace("ỹ", "y")
        .replace("ỵ", "y")
    )
    return f"{base}{random.randint(10, 999)}@example.com"


def random_date(start: date, end: date) -> date:
    days = (end - start).days
    return start + timedelta(days=random.randint(0, days))


def random_datetime_near(target_date: date, start: date, end: date) -> datetime:
    offset_days = random.randint(0, 60)
    dt = datetime.combine(target_date, datetime.min.time()) - timedelta(days=offset_days)
    if dt.date() < start:
        dt = datetime.combine(start, datetime.min.time())
    if dt.date() > end:
        dt = datetime.combine(end, datetime.min.time())
    dt += timedelta(hours=random.randint(0, 23), minutes=random.randint(0, 59))
    return timezone.make_aware(dt, timezone.get_current_timezone())


def choose_status() -> str:
    roll = random.random()
    if roll < 0.12:
        return "cancelled"
    if roll < 0.25:
        return "pending"
    if roll < 0.55:
        return "confirmed"
    if roll < 0.8:
        return "checked_in"
    return "completed"


def main():
    random.seed(2026)

    room_types = list(RoomType.objects.all())
    if not room_types:
        print("No room types found. Seed room types first.")
        return

    amenities = list(Amenity.objects.all())
    rooms_by_type = {}
    for rt in room_types:
        rooms_by_type[rt.room_type_id] = list(
            Room.objects.filter(room_type=rt).values_list("room_id", flat=True)
        )

    start_date = date(2024, 1, 1)
    end_date = date(2026, 12, 31)

    created_ids = []

    for _ in range(300):
        room_type = random.choice(room_types)
        check_in = random_date(start_date, end_date)
        nights = random.randint(1, 7)
        check_out = check_in + timedelta(days=nights)
        status = choose_status()

        full_name = random_name()
        email = random_email(full_name)
        phone = random_phone()

        base_price = Decimal(room_type.base_price or 0)
        total_price = base_price * Decimal(nights)

        with_amenities = random.random() < 0.6
        special_request = None
        if with_amenities and amenities:
            picks = random.sample(amenities, k=min(random.randint(1, 3), len(amenities)))
            special_request = "Amenities: " + ", ".join([p.name for p in picks])
        else:
            special_request = "No extra amenities"

        room_id = None
        room_candidates = rooms_by_type.get(room_type.room_type_id) or []
        if room_candidates and random.random() < 0.35:
            room_id = random.choice(room_candidates)

        booking = Booking.objects.create(
            user=None,
            room_type=room_type,
            room_id=room_id,
            guest_full_name=full_name,
            guest_email=email,
            guest_phone=phone,
            num_adults=random.randint(1, max(1, room_type.max_adults or 1)),
            num_children=random.randint(0, max(0, room_type.max_children or 0)),
            check_in_date=check_in,
            check_out_date=check_out,
            night_count=nights,
            special_request=special_request,
            total_price=total_price,
            currency=room_type.currency or "USD",
            status=status,
        )
        created_ids.append(booking.booking_id)

    # Update created_at to be spread out
    for booking_id in created_ids:
        booking = Booking.objects.filter(booking_id=booking_id).first()
        if not booking:
            continue
        created_at = random_datetime_near(booking.check_in_date, start_date, end_date)
        Booking.objects.filter(booking_id=booking_id).update(created_at=created_at)

    print(f"Seeded {len(created_ids)} bookings (2024-2026).")


if __name__ == "__main__":
    main()

