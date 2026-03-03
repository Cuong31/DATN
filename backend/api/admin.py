from django.contrib import admin
from .models import RoomType, Room, Booking, Review, Amenity, HotelProfile

@admin.register(HotelProfile)
class HotelProfileAdmin(admin.ModelAdmin):
    list_display = ['id', 'name', 'city', 'country', 'rating']
    readonly_fields = ['id']

@admin.register(Amenity)
class AmenityAdmin(admin.ModelAdmin):
    list_display = ['amenity_id', 'name', 'code', 'type']
    list_filter = ['type']
    search_fields = ['name', 'code']

@admin.register(RoomType)
class RoomTypeAdmin(admin.ModelAdmin):
    list_display = ['room_type_id', 'name', 'type', 'stars', 'base_price', 'max_adults']
    list_filter = ['type', 'stars']
    search_fields = ['name', 'description']

@admin.register(Room)
class RoomAdmin(admin.ModelAdmin):
    list_display = ['room_id', 'room_number', 'room_type_id', 'floor', 'status']
    list_filter = ['status', 'floor']
    search_fields = ['room_number']

@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = ['booking_id', 'guest_full_name', 'room_type_id', 'check_in_date', 'check_out_date', 'status']
    list_filter = ['status', 'check_in_date']
    search_fields = ['guest_full_name', 'guest_email']

@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ['review_id', 'guest_name', 'room_type_id', 'rating', 'created_at']
    list_filter = ['rating', 'created_at']
    search_fields = ['content', 'guest_name']
