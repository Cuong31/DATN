from django.db import models
from django.contrib.auth.models import User
from django.conf import settings

# User Profile matching SQLite schema (users table)
class UserProfile(models.Model):
    id = models.AutoField(primary_key=True)
    user = models.OneToOneField(
        User,
        on_delete=models.SET_NULL,
        db_column='user_id',
        related_name='profile',
        null=True,
        blank=True,
    )
    full_name = models.CharField(max_length=100)
    phone = models.CharField(max_length=20, blank=True, null=True)
    role = models.CharField(max_length=20, choices=[
        ('customer', 'Customer'),
        ('staff', 'Staff'),
        ('admin', 'Admin'),
    ], default='customer')
    status = models.CharField(max_length=20, choices=[
        ('active', 'Active'),
        ('locked', 'Locked'),
    ], default='active')
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'users'
        managed = False  # Use existing table

# Hotel Profile
class HotelProfile(models.Model):
    id = models.AutoField(primary_key=True)
    name = models.CharField(max_length=150)
    address = models.CharField(max_length=255, blank=True, null=True)
    city = models.CharField(max_length=100, blank=True, null=True)
    country = models.CharField(max_length=100, blank=True, null=True)
    description = models.TextField(blank=True, null=True)
    rating = models.DecimalField(max_digits=2, decimal_places=1, blank=True, null=True)
    is_active = models.BooleanField(default=True)  # bật/tắt hiển thị
    is_approved = models.BooleanField(default=False)  # duyệt hotel
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'hotel_profile'
        managed = False

# Amenities
class Amenity(models.Model):
    amenity_id = models.AutoField(primary_key=True, db_column='id')
    name = models.CharField(max_length=120)
    code = models.CharField(max_length=60, unique=True)
    type = models.CharField(max_length=50, choices=[
        ('room', 'Room'),
        ('hotel', 'Hotel'),
        ('food_drink', 'Food & Drink'),
        ('entertainment', 'Entertainment'),
        ('wellness', 'Wellness'),
        ('parking', 'Parking'),
        ('security', 'Security'),
        ('accessibility', 'Accessibility'),
    ])
    icon_key = models.CharField(max_length=60, blank=True, null=True)
    
    class Meta:
        db_table = 'amenities'
        managed = False

# Room Types
class RoomType(models.Model):
    room_type_id = models.AutoField(primary_key=True, db_column='id')
    hotel = models.ForeignKey(HotelProfile, on_delete=models.SET_NULL, db_column='hotel_id', null=True, blank=True, related_name='room_types')
    name = models.CharField(max_length=120)
    slug = models.CharField(max_length=120, unique=True)
    area = models.CharField(max_length=150, blank=True, null=True)
    type = models.CharField(max_length=20, choices=[
        ('Room', 'Room'),
        ('Suite', 'Suite'),
    ], default='Room')
    stars = models.IntegerField(default=4)
    description = models.TextField(blank=True, null=True)
    base_price = models.DecimalField(max_digits=10, decimal_places=2)
    currency = models.CharField(max_length=10, default='USD')
    max_adults = models.IntegerField(default=2)
    max_children = models.IntegerField(default=0)
    breakfast_included = models.BooleanField(default=False)
    main_image = models.CharField(max_length=255, blank=True, null=True)
    amenities = models.ManyToManyField(Amenity, through='RoomTypeAmenity', related_name='room_types')
    is_bookable = models.BooleanField(default=True)
    
    class Meta:
        db_table = 'room_types'
        managed = False
    
    def __str__(self):
        return self.name

# Room Type Amenities (N-N relationship)
class RoomTypeAmenity(models.Model):
    id = models.AutoField(primary_key=True, db_column='id')
    room_type = models.ForeignKey(RoomType, on_delete=models.CASCADE, db_column='room_type_id')
    amenity = models.ForeignKey(Amenity, on_delete=models.CASCADE, db_column='amenity_id')
    
    class Meta:
        db_table = 'room_type_amenities'
        unique_together = [['room_type', 'amenity']]
        managed = False

# Physical Rooms
class Room(models.Model):
    room_id = models.AutoField(primary_key=True, db_column='id')
    room_type = models.ForeignKey(RoomType, on_delete=models.CASCADE, db_column='room_type_id', related_name='rooms')
    room_number = models.CharField(max_length=20, unique=True)
    floor = models.IntegerField(blank=True, null=True)
    status = models.CharField(max_length=20, choices=[
        ('available', 'Available'),
        ('occupied', 'Occupied'),
        ('maintenance', 'Maintenance'),
    ], default='available')
    
    class Meta:
        db_table = 'rooms'
        managed = False
    
    def __str__(self):
        return f"{self.room_number}"

class RoomMeta(models.Model):
    # Optional metadata for a physical room (view, feature, image, price delta)
    room = models.OneToOneField(
        Room,
        on_delete=models.CASCADE,
        primary_key=True,
        db_column='room_id',
        related_name='meta',
        db_constraint=False,
    )
    feature = models.CharField(max_length=120, blank=True, null=True)
    location = models.CharField(max_length=120, blank=True, null=True)
    view = models.CharField(max_length=120, blank=True, null=True)
    price_delta = models.DecimalField(max_digits=6, decimal_places=2, default=0)
    image = models.CharField(max_length=255, blank=True, null=True)

    class Meta:
        db_table = 'room_meta'
        managed = False

    def __str__(self):
        return f"Meta for room {self.room_id}"

# Bookings
class Booking(models.Model):
    booking_id = models.AutoField(primary_key=True, db_column='id')
    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, db_column='user_id')
    room_type = models.ForeignKey(RoomType, on_delete=models.CASCADE, db_column='room_type_id')
    room = models.ForeignKey(Room, on_delete=models.SET_NULL, null=True, blank=True, db_column='room_id')
    guest_full_name = models.CharField(max_length=120)
    guest_email = models.CharField(max_length=120)
    guest_phone = models.CharField(max_length=20, blank=True, null=True)
    num_adults = models.IntegerField(default=1)
    num_children = models.IntegerField(default=0)
    check_in_date = models.DateField()
    check_out_date = models.DateField()
    night_count = models.IntegerField()
    special_request = models.TextField(blank=True, null=True)
    total_price = models.DecimalField(max_digits=10, decimal_places=2)
    currency = models.CharField(max_length=10, default='USD')
    status = models.CharField(max_length=20, choices=[
        ('pending', 'Pending'),
        ('confirmed', 'Confirmed'),
        ('checked_in', 'Checked In'),
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
    ], default='pending')
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'bookings'
        managed = False
    
    def __str__(self):
        return f"{self.guest_full_name} - {self.room_type.name if self.room_type else 'room type'}"

# Payments
class Payment(models.Model):
    payment_id = models.AutoField(primary_key=True, db_column='id')
    booking = models.ForeignKey(Booking, on_delete=models.CASCADE, db_column='booking_id')
    method = models.CharField(max_length=20, choices=[
        ('credit_card', 'Credit Card'),
        ('momo', 'MoMo'),
        ('zalo', 'Zalo'),
        ('cash', 'Cash'),
        ('other', 'Other'),
    ])
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    currency = models.CharField(max_length=10, default='USD')
    status = models.CharField(max_length=20, choices=[
        ('pending', 'Pending'),
        ('paid', 'Paid'),
        ('failed', 'Failed'),
        ('refunded', 'Refunded'),
    ], default='pending')
    transaction_id = models.CharField(max_length=255, blank=True, null=True)
    paid_at = models.DateTimeField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'payments'
        managed = False

# Reviews
class Review(models.Model):
    review_id = models.AutoField(primary_key=True, db_column='id')
    room_type = models.ForeignKey(RoomType, on_delete=models.SET_NULL, blank=True, null=True, db_column='room_type_id')
    user = models.ForeignKey(User, on_delete=models.SET_NULL, blank=True, null=True, db_column='user_id')
    booking = models.ForeignKey(Booking, on_delete=models.SET_NULL, blank=True, null=True, db_column='booking_id')
    guest_name = models.CharField(max_length=120, blank=True, null=True)
    rating = models.IntegerField()
    content = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'reviews'
        managed = False
    
    def __str__(self):
        return f"{self.guest_name or self.user} - {self.rating}/5"

class CartItem(models.Model):
    cart_item_id = models.AutoField(primary_key=True)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='cart_items')
    room_type = models.ForeignKey(RoomType, on_delete=models.SET_NULL, null=True, db_column='room_type_id')
    room = models.ForeignKey(Room, on_delete=models.SET_NULL, null=True, blank=True, db_column='room_id')
    check_in_date = models.DateField()
    check_out_date = models.DateField()
    num_adults = models.IntegerField(default=1)
    num_children = models.IntegerField(default=0)
    special_request = models.TextField(blank=True, null=True)
    price_snapshot = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    currency = models.CharField(max_length=10, default='USD')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'cart_items'
        managed = True

    def __str__(self):
        return f"CartItem {self.cart_item_id} - {self.user}"

# Staff Operations (managed tables for staff dashboard)
class RoomHousekeeping(models.Model):
    room = models.OneToOneField(
        Room,
        on_delete=models.CASCADE,
        db_column='room_id',
        related_name='housekeeping',
    )
    status = models.CharField(max_length=20, choices=[
        ('clean', 'Clean'),
        ('dirty', 'Dirty'),
        ('repair', 'Repair'),
    ], default='clean')
    note = models.TextField(blank=True, null=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'staff_housekeeping'
        managed = True


class StaffPayment(models.Model):
    booking = models.OneToOneField(
        Booking,
        on_delete=models.CASCADE,
        db_column='booking_id',
        related_name='staff_payment',
    )
    method = models.CharField(max_length=20, choices=[
        ('cash', 'Cash'),
        ('card', 'Card'),
        ('transfer', 'Transfer'),
        ('other', 'Other'),
    ], default='cash')
    amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    status = models.CharField(max_length=20, choices=[
        ('pending', 'Pending'),
        ('paid', 'Paid'),
    ], default='pending')
    note = models.TextField(blank=True, null=True)
    paid_at = models.DateTimeField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'staff_payments'
        managed = True


class ServiceCharge(models.Model):
    booking = models.ForeignKey(
        Booking,
        on_delete=models.CASCADE,
        db_column='booking_id',
        related_name='service_charges',
    )
    service_type = models.CharField(max_length=20, choices=[
        ('food', 'Food'),
        ('laundry', 'Laundry'),
        ('spa', 'Spa'),
        ('other', 'Other'),
    ])
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    note = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'staff_service_charges'
        managed = True


class GuestIdentity(models.Model):
    booking = models.OneToOneField(
        Booking,
        on_delete=models.CASCADE,
        db_column='booking_id',
        related_name='guest_identity',
    )
    id_type = models.CharField(max_length=20, choices=[
        ('cccd', 'CCCD'),
        ('passport', 'Passport'),
        ('other', 'Other'),
    ], default='cccd')
    id_number = models.CharField(max_length=50, blank=True, null=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'staff_guest_identity'
        managed = True


# Admin features (managed tables)
class PaymentMethod(models.Model):
    code = models.CharField(max_length=30, unique=True)
    name = models.CharField(max_length=120)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'admin_payment_methods'
        managed = True


class Invoice(models.Model):
    booking = models.ForeignKey(Booking, on_delete=models.CASCADE, db_column='booking_id', related_name='invoices')
    invoice_number = models.CharField(max_length=50, unique=True)
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    status = models.CharField(max_length=20, choices=[
        ('issued', 'Issued'),
        ('paid', 'Paid'),
        ('cancelled', 'Cancelled'),
    ], default='issued')
    issued_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'admin_invoices'
        managed = True


class Refund(models.Model):
    booking = models.ForeignKey(Booking, on_delete=models.CASCADE, db_column='booking_id', related_name='refunds')
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    reason = models.TextField(blank=True, null=True)
    status = models.CharField(max_length=20, choices=[
        ('pending', 'Pending'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
    ], default='pending')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'admin_refunds'
        managed = True


class Voucher(models.Model):
    code = models.CharField(max_length=50, unique=True)
    description = models.TextField(blank=True, null=True)
    discount_type = models.CharField(max_length=20, choices=[
        ('percent', 'Percent'),
        ('fixed', 'Fixed'),
    ])
    value = models.DecimalField(max_digits=10, decimal_places=2)
    max_discount = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True)
    min_total = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True)
    start_date = models.DateField(blank=True, null=True)
    end_date = models.DateField(blank=True, null=True)
    usage_limit = models.IntegerField(default=0)
    used_count = models.IntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'admin_vouchers'
        managed = True


class Promotion(models.Model):
    name = models.CharField(max_length=120)
    description = models.TextField(blank=True, null=True)
    discount_type = models.CharField(max_length=20, choices=[
        ('percent', 'Percent'),
        ('fixed', 'Fixed'),
    ])
    value = models.DecimalField(max_digits=10, decimal_places=2)
    start_date = models.DateField(blank=True, null=True)
    end_date = models.DateField(blank=True, null=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'admin_promotions'
        managed = True


class CancellationPolicy(models.Model):
    name = models.CharField(max_length=120)
    description = models.TextField(blank=True, null=True)
    hours_before_checkin = models.IntegerField(default=0)
    refund_percent = models.IntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'admin_cancellation_policies'
        managed = True


class SystemConfig(models.Model):
    key = models.CharField(max_length=80, unique=True)
    value = models.TextField(blank=True, null=True)
    description = models.TextField(blank=True, null=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'admin_system_config'
        managed = True


class AuditLog(models.Model):
    actor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)
    module = models.CharField(max_length=50)
    action = models.CharField(max_length=50)
    target_id = models.CharField(max_length=50, blank=True, null=True)
    detail = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'admin_audit_logs'
        managed = True


class BookingItem(models.Model):
    booking = models.ForeignKey(Booking, on_delete=models.CASCADE, db_column='booking_id', related_name='items')
    room_type = models.ForeignKey(RoomType, on_delete=models.CASCADE, db_column='room_type_id')
    quantity = models.IntegerField(default=1)
    adults = models.IntegerField(default=1)
    children = models.IntegerField(default=0)
    subtotal_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    currency = models.CharField(max_length=10, default='VND')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'booking_items'
        managed = True
        indexes = [
            models.Index(fields=['booking'], name='idx_booking_items_booking'),
            models.Index(fields=['room_type'], name='idx_booking_items_roomtype'),
        ]


class BookingItemNight(models.Model):
    booking_item = models.ForeignKey(BookingItem, on_delete=models.CASCADE, db_column='booking_item_id', related_name='nights')
    date = models.DateField()
    price_per_night = models.DecimalField(max_digits=12, decimal_places=2)
    currency = models.CharField(max_length=10, default='VND')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'booking_item_nights'
        managed = True
        unique_together = [['booking_item', 'date']]
        indexes = [
            models.Index(fields=['date'], name='idx_nights_date'),
        ]


class BookingRoom(models.Model):
    booking_item = models.ForeignKey(BookingItem, on_delete=models.CASCADE, db_column='booking_item_id', related_name='room_assignments')
    room = models.ForeignKey(Room, on_delete=models.CASCADE, db_column='room_id')
    assigned_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'booking_rooms'
        managed = True
        indexes = [
            models.Index(fields=['room'], name='idx_booking_rooms_room'),
        ]


class InventoryRoomTypeDate(models.Model):
    room_type = models.ForeignKey(RoomType, on_delete=models.CASCADE, db_column='room_type_id', related_name='inventory_dates')
    date = models.DateField()
    total_rooms = models.IntegerField()
    available_rooms = models.IntegerField()
    stop_sell = models.BooleanField(default=False)
    min_stay = models.IntegerField(blank=True, null=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'inventory_room_type_date'
        managed = True
        unique_together = [['room_type', 'date']]
        indexes = [
            models.Index(fields=['date'], name='idx_inventory_date'),
        ]


class BookingStatusHistory(models.Model):
    booking = models.ForeignKey(Booking, on_delete=models.CASCADE, db_column='booking_id', related_name='status_history')
    from_status = models.CharField(max_length=20, blank=True, null=True)
    to_status = models.CharField(max_length=20)
    changed_at = models.DateTimeField(auto_now_add=True)
    changed_by_user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True,
        db_column='changed_by_user_id'
    )
    note = models.TextField(blank=True, null=True)

    class Meta:
        db_table = 'booking_status_history'
        managed = True
        indexes = [
            models.Index(fields=['booking'], name='idx_bsh_booking'),
        ]


class Addon(models.Model):
    name = models.CharField(max_length=120)
    type = models.CharField(max_length=50)
    pricing_model = models.CharField(max_length=20)
    price = models.DecimalField(max_digits=12, decimal_places=2)
    currency = models.CharField(max_length=10, default='VND')
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'addons'
        managed = True


class BookingAddon(models.Model):
    booking = models.ForeignKey(Booking, on_delete=models.CASCADE, db_column='booking_id', related_name='addons')
    addon = models.ForeignKey(Addon, on_delete=models.CASCADE, db_column='addon_id')
    qty = models.IntegerField(default=1)
    unit_price = models.DecimalField(max_digits=12, decimal_places=2)
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'booking_addons'
        managed = True
        indexes = [
            models.Index(fields=['booking'], name='idx_booking_addons_booking'),
        ]


class SeasonalPricing(models.Model):
    room_type = models.ForeignKey(RoomType, on_delete=models.CASCADE, db_column='room_type_id', related_name='seasonal_prices')
    start_date = models.DateField()
    end_date = models.DateField()
    price_override = models.DecimalField(max_digits=12, decimal_places=2, blank=True, null=True)
    price_multiplier = models.DecimalField(max_digits=6, decimal_places=2, blank=True, null=True)
    name = models.CharField(max_length=120, blank=True, null=True)
    note = models.TextField(blank=True, null=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'seasonal_pricing'
        managed = True
        indexes = [
            models.Index(fields=['room_type'], name='idx_seasonal_price_roomtype'),
            models.Index(fields=['start_date', 'end_date'], name='idx_seasonal_price_range'),
        ]


class RoomTypeAddon(models.Model):
    room_type = models.ForeignKey(RoomType, on_delete=models.CASCADE, db_column='room_type_id', related_name='room_addons')
    addon = models.ForeignKey(Addon, on_delete=models.CASCADE, db_column='addon_id', related_name='room_addons')
    is_active = models.BooleanField(default=True)
    inventory_type = models.CharField(max_length=30, choices=[
        ('unlimited', 'Unlimited'),
        ('inventory_limited', 'Inventory Limited'),
        ('rule_limited', 'Rule Limited'),
    ], default='unlimited')
    total_quantity = models.IntegerField(blank=True, null=True)
    rule_type = models.CharField(max_length=50, blank=True, null=True)
    rule_payload = models.JSONField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'room_type_addons'
        managed = True
        unique_together = [['room_type', 'addon']]
        indexes = [
            models.Index(fields=['room_type'], name='idx_room_addons_roomtype'),
            models.Index(fields=['addon'], name='idx_room_addons_addon'),
        ]


class BookingSession(models.Model):
    session_id = models.UUIDField(primary_key=True)
    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, db_column='user_id')
    room_type = models.ForeignKey(RoomType, on_delete=models.SET_NULL, null=True, blank=True, db_column='room_type_id')
    room = models.ForeignKey(Room, on_delete=models.SET_NULL, null=True, blank=True, db_column='room_id')
    check_in_date = models.DateField(blank=True, null=True)
    check_out_date = models.DateField(blank=True, null=True)
    num_adults = models.IntegerField(default=1)
    num_children = models.IntegerField(default=0)
    status = models.CharField(max_length=20, choices=[
        ('active', 'Active'),
        ('confirmed', 'Confirmed'),
        ('cancelled', 'Cancelled'),
        ('expired', 'Expired'),
    ], default='active')
    expires_at = models.DateTimeField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'booking_sessions'
        managed = True
        indexes = [
            models.Index(fields=['user'], name='idx_booking_session_user'),
            models.Index(fields=['status'], name='idx_booking_session_status'),
            models.Index(fields=['expires_at'], name='idx_booking_session_exp'),
        ]


class AddonHold(models.Model):
    session = models.ForeignKey(BookingSession, on_delete=models.CASCADE, db_column='booking_session_id', related_name='holds')
    addon = models.ForeignKey(Addon, on_delete=models.CASCADE, db_column='addon_id')
    room_type = models.ForeignKey(RoomType, on_delete=models.SET_NULL, null=True, blank=True, db_column='room_type_id')
    room = models.ForeignKey(Room, on_delete=models.SET_NULL, null=True, blank=True, db_column='room_id')
    qty = models.IntegerField(default=1)
    expires_at = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'addon_holds'
        managed = True
        unique_together = [['session', 'addon']]
        indexes = [
            models.Index(fields=['addon'], name='idx_addon_holds_addon'),
            models.Index(fields=['room_type'], name='idx_addon_holds_roomtype'),
            models.Index(fields=['expires_at'], name='idx_addon_holds_exp'),
        ]


class AddonEvent(models.Model):
    session = models.ForeignKey(BookingSession, on_delete=models.CASCADE, db_column='booking_session_id', related_name='events')
    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, db_column='user_id')
    addon = models.ForeignKey(Addon, on_delete=models.SET_NULL, null=True, blank=True, db_column='addon_id')
    event_type = models.CharField(max_length=30, choices=[
        ('addon_view', 'Addon View'),
        ('addon_select', 'Addon Select'),
        ('addon_unselect', 'Addon Unselect'),
        ('addon_qty_change', 'Addon Qty Change'),
        ('booking_confirm', 'Booking Confirm'),
    ])
    room_type = models.ForeignKey(RoomType, on_delete=models.SET_NULL, null=True, blank=True, db_column='room_type_id')
    room = models.ForeignKey(Room, on_delete=models.SET_NULL, null=True, blank=True, db_column='room_id')
    check_in_date = models.DateField(blank=True, null=True)
    check_out_date = models.DateField(blank=True, null=True)
    num_adults = models.IntegerField(blank=True, null=True)
    num_children = models.IntegerField(blank=True, null=True)
    payload = models.JSONField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'addon_events'
        managed = True
        indexes = [
            models.Index(fields=['session'], name='idx_addon_events_session'),
            models.Index(fields=['user'], name='idx_addon_events_user'),
            models.Index(fields=['event_type'], name='idx_addon_events_type'),
        ]


class AddonRecommendationCache(models.Model):
    cache_key = models.CharField(max_length=255, unique=True)
    model_version = models.CharField(max_length=40)
    data = models.JSONField()
    expires_at = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'addon_recommendation_cache'
        managed = True
        indexes = [
            models.Index(fields=['expires_at'], name='idx_addon_cache_exp'),
        ]
