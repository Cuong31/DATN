from django.contrib import admin
from .models import (
    RoomType,
    Room,
    Booking,
    Review,
    Amenity,
    HotelProfile,
    CartItem,
    RoomHousekeeping,
    StaffPayment,
    ServiceCharge,
    GuestIdentity,
    AuditLog,
)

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


@admin.register(CartItem)
class CartItemAdmin(admin.ModelAdmin):
    list_display = ['cart_item_id', 'user', 'booking_ref', 'room_type', 'check_in_date', 'check_out_date', 'created_at']
    list_filter = ['currency', 'check_in_date', 'check_out_date']
    search_fields = ['guest_full_name', 'guest_email', 'guest_phone']


@admin.register(RoomHousekeeping)
class RoomHousekeepingAdmin(admin.ModelAdmin):
    list_display = ['id', 'room', 'status', 'updated_at']
    list_filter = ['status', 'updated_at']
    search_fields = ['room__room_number', 'note']


@admin.register(StaffPayment)
class StaffPaymentAdmin(admin.ModelAdmin):
    list_display = ['id', 'booking', 'method', 'amount', 'status', 'paid_at', 'created_at']
    list_filter = ['status', 'method', 'created_at']
    search_fields = ['booking__guest_full_name', 'booking__guest_email', 'booking__booking_id']


@admin.register(ServiceCharge)
class ServiceChargeAdmin(admin.ModelAdmin):
    list_display = ['id', 'booking', 'service_type', 'amount', 'created_at']
    list_filter = ['service_type', 'created_at']
    search_fields = ['booking__guest_full_name', 'booking__booking_id', 'note']


@admin.register(GuestIdentity)
class GuestIdentityAdmin(admin.ModelAdmin):
    list_display = ['id', 'booking', 'id_type', 'id_number', 'updated_at']
    list_filter = ['id_type', 'updated_at']
    search_fields = ['booking__guest_full_name', 'booking__booking_id', 'id_number']


@admin.register(AuditLog)
class AuditLogAdmin(admin.ModelAdmin):
    list_display = ['id', 'actor', 'module', 'action', 'target_id', 'created_at']
    list_filter = ['module', 'action', 'created_at']
    search_fields = ['actor__username', 'detail', 'target_id']
