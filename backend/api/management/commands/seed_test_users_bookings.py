import random
from datetime import datetime, timedelta

from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from django.utils import timezone

from api.models import Booking, RoomType, UserProfile


class Command(BaseCommand):
    help = "Seed test customer users and assign bookings to them."

    def add_arguments(self, parser):
        parser.add_argument("--count", type=int, default=30)
        parser.add_argument("--per-user", type=int, default=1)
        parser.add_argument("--start", type=str, default="2024-01-01")
        parser.add_argument("--end", type=str, default="2025-12-31")

    def handle(self, *args, **options):
        count = options["count"]
        per_user = options["per_user"]
        start_date = datetime.fromisoformat(options["start"]).date()
        end_date = datetime.fromisoformat(options["end"]).date()

        room_types = list(RoomType.objects.all())
        if not room_types:
            self.stdout.write(self.style.ERROR("No room types found. Seed rooms first."))
            return

        created_users = 0
        created_bookings = 0
        for idx in range(1, count + 1):
            email = f"test{idx}@gmail.com"
            user, created = User.objects.get_or_create(
                username=email,
                defaults={"email": email, "first_name": f"Test{idx}"},
            )
            user.set_password("1")
            user.save(update_fields=["password"])
            if created:
                created_users += 1
            try:
                UserProfile.objects.get_or_create(
                    user=user,
                    defaults={
                        "full_name": user.first_name or email.split("@")[0],
                        "role": "customer",
                        "status": "active",
                    },
                )
            except Exception:
                # Profile table might not be writable in some setups
                pass

            existing = Booking.objects.filter(user_id=user.id).count()
            to_create = max(per_user - existing, 0)
            for _ in range(to_create):
                rt = random.choice(room_types)
                days_range = (end_date - start_date).days
                check_in = start_date + timedelta(days=random.randint(0, max(days_range, 1)))
                stay_len = random.randint(1, 5)
                check_out = check_in + timedelta(days=stay_len)
                total_price = (rt.base_price or 0) * stay_len
                Booking.objects.create(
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
                created_bookings += 1

        self.stdout.write(
            self.style.SUCCESS(
                f"Users created: {created_users}. Bookings created: {created_bookings}."
            )
        )

