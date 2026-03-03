import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'hotel_backend.settings')
django.setup()

from api.models import Room

# Create sample rooms
rooms_data = [
    {
        'name': 'Standard Room',
        'description': 'Simple and comfortable for solo travelers.',
        'price': 40,
        'image': '/images/standardroom.jpg',
        'area': 'Romania Hotel, Bucharest',
        'type': 'Room',
        'stars': 4,
        'guests': '2 adults',
        'amenities_left': ['Air conditioning', 'City view', 'Work desk'],
        'amenities_right': ['Free Wi-Fi', 'Elevator', '24/7 Front desk'],
        'rating_text': '8.4/10 Very good',
        'reviews_count': '247 reviews',
    },
    {
        'name': 'Superior Room',
        'description': 'Spacious room with elegant design.',
        'price': 55,
        'image': '/images/superiorroom.jpg',
        'area': 'Romania Hotel, Bucharest',
        'type': 'Room',
        'stars': 4,
        'guests': '2 adults',
        'amenities_left': ['Window view', 'Smart TV 43in', 'Mini bar'],
        'amenities_right': ['Free Wi-Fi', 'Elevator', 'Workspace'],
        'rating_text': '8.8/10 Excellent',
        'reviews_count': '189 reviews',
    },
    {
        'name': 'Deluxe Room',
        'description': 'Spacious room with elegant design and city views.',
        'price': 75,
        'image': '/images/deluxeseaviewroom.jpg',
        'area': 'Romania Hotel, Bucharest',
        'type': 'Room',
        'stars': 4,
        'guests': '3 adults, 1 child',
        'amenities_left': ['Spacious layout', 'Mini bar', 'Work desk'],
        'amenities_right': ['Free Wi-Fi', 'Gym access', 'Room service'],
        'rating_text': '9.1/10 Excellent',
        'reviews_count': '331 reviews',
    },
]

for room_data in rooms_data:
    room, created = Room.objects.get_or_create(
        name=room_data['name'],
        defaults=room_data
    )
    if created:
        print(f"Created room: {room.name}")
    else:
        print(f"Room already exists: {room.name}")

print("\n✅ Sample data created successfully!")

