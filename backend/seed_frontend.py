"""
Seed data aligned with frontend roomsData.js.
Creates amenities, room types (with images/prices), and sample rooms.
Idempotent: uses get_or_create; can be run multiple times.
"""

import os
import re
import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "hotel_backend.settings")
django.setup()

from api.models import Amenity, RoomType, RoomTypeAmenity, Room, RoomMeta  # noqa: E402


def slugify(text: str) -> str:
    text = re.sub(r"[^\w\s-]", "", text).strip().lower()
    text = re.sub(r"[\s-]+", "-", text)
    return text or "item"


def codeify(text: str) -> str:
    return slugify(text).replace("-", "_")


# Canonical amenity list (23 items) to align with frontend expectations
ALLOWED_AMENITIES = [
    "Air conditioning",
    "Free Wi-Fi",
    "Work desk",
    "City view",
    "Elevator",
    "24/7 Front desk",
    "Window view",
    "Smart TV 43in",
    "Smart TV",
    "Mini bar",
    "Workspace",
    "Spacious layout",
    "Gym access",
    "Room service",
    "Large room",
    "Premium bedding",
    "Seating area",
    "Laundry service",
    "Large work desk",
    "Coffee/tea setup",
    "Private balcony",
    "Living area",
    "Gym",
]


ROOMS_DATA = [
    {
        "name": "Standard Room",
        "slug": "standard-room",
        "area": "Romania Hotel, Bucharest",
        "type": "Room",
        "stars": 4,
        "image": "/images/standardroom.jpg",
        "price": 40,
        "guests": "2 adults",
        "amenities": [
            "Air conditioning",
            "City view",
            "Work desk",
            "Free Wi-Fi",
            "Elevator",
            "24/7 Front desk",
        ],
    },
    {
        "name": "Superior Room",
        "slug": "superior-room",
        "area": "Romania Hotel, Bucharest",
        "type": "Room",
        "stars": 4,
        "image": "/images/superiorroom.jpg",
        "price": 55,
        "guests": "2 adults",
        "amenities": [
            "Window view",
            "Smart TV 43in",
            "Mini bar",
            "Free Wi-Fi",
            "Elevator",
            "Workspace",
        ],
    },
    {
        "name": "Deluxe Room",
        "slug": "deluxe-room",
        "area": "Romania Hotel, Bucharest",
        "type": "Room",
        "stars": 4,
        "image": "/images/deluxeseaviewroom.jpg",
        "price": 75,
        "guests": "3 adults, 1 child",
        "amenities": [
            "Spacious layout",
            "Mini bar",
            "Work desk",
            "Free Wi-Fi",
            "Gym access",
            "Room service",
        ],
    },
    {
        "name": "Deluxe Twin Room",
        "slug": "deluxe-twin-room",
        "area": "Romania Hotel, Bucharest",
        "type": "Room",
        "stars": 4,
        "image": "/images/premierroom.jpg",
        "price": 78,
        "guests": "2 adults, 1 child",
        "amenities": [
            "Large room",
            "Premium bedding",
            "Air conditioning",
            "Free Wi-Fi",
            "Smart TV",
            "Room service",
        ],
    },
    {
        "name": "Family Room",
        "slug": "family-room",
        "area": "Romania Hotel, Bucharest",
        "type": "Room",
        "stars": 4,
        "image": "/images/studioroom.jpg",
        "price": 95,
        "guests": "3 adults, 2 children",
        "amenities": [
            "Seating area",
            "Work desk",
            "Air conditioning",
            "Free Wi-Fi",
            "Laundry service",
            "Elevator",
        ],
    },
    {
        "name": "Executive Room",
        "slug": "executive-room",
        "area": "Romania Hotel, Bucharest",
        "type": "Room",
        "stars": 4,
        "image": "/images/familysuite.jpg",
        "price": 110,
        "guests": "2 adults, 1 child",
        "amenities": [
            "Large work desk",
            "Premium bedding",
            "Coffee/tea setup",
            "Free Wi-Fi",
            "Gym access",
            "Room service",
        ],
    },
    {
        "name": "Junior Suite",
        "slug": "junior-suite",
        "area": "Romania Hotel, Bucharest",
        "type": "Suite",
        "stars": 5,
        "image": "/images/juniorsuite.jpg",
        "price": 125,
        "guests": "3 guests",
        "amenities": [
            "Private balcony",
            "Living area",
            "Mini bar",
            "Free Wi-Fi",
            "Gym",
            "24/7 service",
        ],
    },
    {
        "name": "Suite Room",
        "slug": "suite-room",
        "area": "Romania Hotel, Bucharest",
        "type": "Suite",
        "stars": 5,
        "image": "/images/royalsuite.jpg",
        "price": 140,
        "guests": "3 guests",
        "amenities": [
            "Living room",
            "Premium bar",
            "Comfortable sofa",
            "Free Wi-Fi",
            "Room service",
            "Private lounge access",
        ],
    },
    {
        "name": "Presidential Suite",
        "slug": "presidential-suite",
        "area": "Romania Hotel, Bucharest",
        "type": "Suite",
        "stars": 5,
        "image": "/images/presidentialsuite.jpg",
        "price": 220,
        "guests": "2 adults, 2 children",
        "amenities": [
            "Private lounge",
            "Spacious living area",
            "Luxury sofa",
            "VIP services",
            "Jacuzzi",
            "24/7 butler",
        ],
    },
]


def parse_guest_counts(guest_text: str):
    adults = 2
    children = 0
    if not guest_text:
        return adults, children
    nums = [int(x) for x in re.findall(r"(\d+)", guest_text)]
    if nums:
        adults = nums[0]
        if len(nums) > 1:
            children = nums[1]
    return adults, children


def seed(reset_amenities: bool = True):
    if reset_amenities:
        RoomTypeAmenity.objects.all().delete()
        Amenity.objects.all().delete()
        print("Reset amenities and room_type_amenities")

    # Create amenity master data from canonical list
    for text in ALLOWED_AMENITIES:
        code = codeify(text)
        obj, created = Amenity.objects.get_or_create(
            code=code, defaults={"name": text, "type": "room"}
        )
        print("Amenity", code, "created" if created else "exists")

    # Create room types
    room_type_objs = {}
    for data in ROOMS_DATA:
        max_adults, max_children = parse_guest_counts(data.get("guests", ""))
        defaults = {
            "name": data["name"],
            "area": data["area"],
            "type": data["type"],
            "stars": data["stars"],
            "description": data["name"],
            "base_price": data["price"],
            "currency": "USD",
            "max_adults": max_adults,
            "max_children": max_children,
            "breakfast_included": False,
            "main_image": data["image"],
        }
        rt, created = RoomType.objects.get_or_create(slug=data["slug"], defaults=defaults)
        if not created:
            # keep DB aligned with frontend data
            for k, v in defaults.items():
                setattr(rt, k, v)
            rt.save(update_fields=list(defaults.keys()))
        room_type_objs[data["slug"]] = rt
        print("RoomType", data["slug"], "created" if created else "exists")

        # Link amenities (only those in allowed list)
        for text in data["amenities"]:
            if text not in ALLOWED_AMENITIES:
                continue
            am = Amenity.objects.get(code=codeify(text))
            RoomTypeAmenity.objects.get_or_create(room_type=rt, amenity=am)
        print("Linked amenities for", data["slug"])

    # Create sample physical rooms with meta (price delta, view, image)
    room_specs = [
        # (room_number, slug, floor, feature, location, view, price_delta, image)
        ("101", "standard-room", 1, "Cozy", "Near lobby", "No view", 0, "/images/standardroom.jpg"),
        ("102", "standard-room", 1, "Corner", "Near elevator", "City view", 1, "/images/RoomsSection1.jpg"),
        ("201", "deluxe-room", 2, "Partial sea", "Near restaurant", "Sea view", 1, "/images/deluxeseaviewroom.jpg"),
        ("202", "deluxe-room", 2, "Full sea", "Near restaurant", "Sea view", 2, "/images/RoomsSection2.jpg"),
        ("301", "family-room", 3, "Family", "Near kids area", "Courtyard", 0, "/images/studioroom.jpg"),
        ("302", "family-room", 3, "City", "Near elevator", "City view", 1, "/images/RoomsSection3.jpg"),
        ("401", "suite-room", 4, "Skyline", "Quiet wing", "City skyline", 2, "/images/royalsuite.jpg"),
        ("402", "presidential-suite", 4, "Penthouse", "VIP wing", "Panoramic", 3, "/images/presidentialsuite.jpg"),
    ]

    for number, slug, floor, feature, location, view, price_delta, image in room_specs:
        rt = room_type_objs[slug]
        room, _ = Room.objects.get_or_create(
            room_number=number,
            defaults={
                "room_type_id": rt.room_type_id,
                "floor": floor,
                "status": "available",
            },
        )
        RoomMeta.objects.update_or_create(
            room=room,
            defaults={
                "feature": feature,
                "location": location,
                "view": view,
                "price_delta": price_delta,
                "image": image,
            },
        )
    print("Rooms created/checked with meta")


if __name__ == "__main__":
    # reset_amenities=True ensures count matches ALLOWED_AMENITIES
    seed(reset_amenities=True)

