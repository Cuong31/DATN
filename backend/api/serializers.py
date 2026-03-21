from rest_framework import serializers
from django.contrib.auth.models import User
from django.db.models import Avg
from datetime import timedelta
from django.utils import timezone
from decimal import Decimal
from .models import (
    RoomType, RoomMeta, Room, Booking, Review, Amenity, UserProfile, CartItem,
    HotelProfile, RoomHousekeeping, StaffPayment, ServiceCharge, GuestIdentity,
    AuditLog,
    Addon, BookingAddon, RoomTypeAddon, BookingSession, AddonHold, AddonEvent, AddonRecommendationCache,
    SeasonalPricing
)

class UserSerializer(serializers.ModelSerializer):
    full_name = serializers.SerializerMethodField()
    role = serializers.SerializerMethodField()
    
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name', 'full_name', 'role']
        read_only_fields = ['id']
    
    def _profile(self, obj):
        cache_loaded = getattr(obj, '_serializer_profile_loaded', False)
        if cache_loaded:
            return getattr(obj, '_serializer_profile_cache', None)
        profile = None
        try:
            profile = obj.profile
        except UserProfile.DoesNotExist:
            profile = None
        obj._serializer_profile_cache = profile
        obj._serializer_profile_loaded = True
        return profile
    
    def get_full_name(self, obj):
        profile = self._profile(obj)
        if profile and profile.full_name:
            return profile.full_name
        return obj.get_full_name() or obj.username
    
    def get_role(self, obj):
        profile = self._profile(obj)
        if profile and profile.role:
            return profile.role
        return 'customer'

class AdminUserSerializer(serializers.ModelSerializer):
    full_name = serializers.SerializerMethodField()
    phone = serializers.SerializerMethodField()
    role = serializers.SerializerMethodField()
    status = serializers.SerializerMethodField()
    profile_id = serializers.SerializerMethodField()
    password = serializers.CharField(write_only=True, required=False, allow_blank=True)

    class Meta:
        model = User
        fields = [
            'id', 'username', 'email', 'first_name', 'last_name',
            'full_name', 'phone', 'role', 'status', 'profile_id', 'password'
        ]
        read_only_fields = ['id', 'username']

    def _profile(self, obj):
        cache_loaded = getattr(obj, '_serializer_profile_loaded', False)
        if cache_loaded:
            return getattr(obj, '_serializer_profile_cache', None)
        profile = None
        try:
            profile = obj.profile
        except UserProfile.DoesNotExist:
            profile = None
        obj._serializer_profile_cache = profile
        obj._serializer_profile_loaded = True
        return profile

    def get_full_name(self, obj):
        profile = self._profile(obj)
        if profile and profile.full_name:
            return profile.full_name
        return obj.get_full_name() or obj.username

    def get_phone(self, obj):
        profile = self._profile(obj)
        return getattr(profile, 'phone', None)

    def get_role(self, obj):
        profile = self._profile(obj)
        return getattr(profile, 'role', 'customer') if profile else 'customer'

    def get_status(self, obj):
        profile = self._profile(obj)
        return getattr(profile, 'status', 'active') if profile else 'active'

    def get_profile_id(self, obj):
        profile = self._profile(obj)
        return profile.id if profile else None

    def update(self, instance, validated_data):
        profile = self._profile(instance)
        if profile is None:
            profile = UserProfile.objects.create(
                user=instance,
                full_name=instance.get_full_name() or instance.username,
                role='customer',
                status='active',
            )
        next_role = validated_data.get('role', profile.role)
        profile.full_name = validated_data.get('full_name', profile.full_name)
        profile.phone = validated_data.get('phone', profile.phone)
        profile.role = next_role
        profile.status = validated_data.get('status', profile.status)
        profile.save(update_fields=['full_name', 'phone', 'role', 'status'])
        if next_role == 'admin':
            instance.is_staff = True
            instance.is_superuser = True
        elif next_role == 'staff':
            instance.is_staff = True
            instance.is_superuser = False
        else:
            instance.is_staff = False
            instance.is_superuser = False
        instance.save(update_fields=['is_staff', 'is_superuser'])
        return instance

    def create(self, validated_data):
        email = validated_data.get('email')
        if not email:
            raise serializers.ValidationError({'email': 'Email is required'})
        password = validated_data.pop('password', None) or '12345678'
        role = validated_data.get('role') or 'customer'
        user = User.objects.create_user(username=email, email=email, password=password)
        if role == 'admin':
            user.is_staff = True
            user.is_superuser = True
        elif role == 'staff':
            user.is_staff = True
            user.is_superuser = False
        else:
            user.is_staff = False
            user.is_superuser = False
        user.save(update_fields=['is_staff', 'is_superuser'])
        full_name = validated_data.get('full_name') or email.split('@')[0]
        phone = validated_data.get('phone')
        status_val = validated_data.get('status') or 'active'
        UserProfile.objects.create(
            user=user,
            full_name=full_name,
            phone=phone,
            role=role,
            status=status_val,
        )
        return user

class HotelSerializer(serializers.ModelSerializer):
    class Meta:
        model = HotelProfile
        fields = [
            'id', 'name', 'address', 'city', 'country', 'description',
            'rating', 'is_active', 'is_approved', 'created_at'
        ]
        read_only_fields = ['id', 'created_at']

class HotelListSerializer(serializers.ModelSerializer):
    class Meta:
        model = HotelProfile
        fields = ['id', 'name', 'city', 'country', 'is_active', 'is_approved', 'rating']

class AmenitySerializer(serializers.ModelSerializer):
    class Meta:
        model = Amenity
        fields = ['amenity_id', 'name', 'code', 'type', 'icon_key']

class RoomTypeSerializer(serializers.ModelSerializer):
    id = serializers.IntegerField(source='room_type_id', read_only=True)
    price = serializers.DecimalField(source='base_price', max_digits=10, decimal_places=2, read_only=True)
    image = serializers.SerializerMethodField()
    amenities_list = serializers.SerializerMethodField()
    amenitiesLeft = serializers.SerializerMethodField()
    amenitiesRight = serializers.SerializerMethodField()
    reviews_count = serializers.SerializerMethodField()
    rating_text = serializers.SerializerMethodField()
    guests = serializers.SerializerMethodField()
    hotel_id = serializers.IntegerField(required=False, allow_null=True)
    is_bookable = serializers.BooleanField(required=False)
    
    class Meta:
        model = RoomType
        fields = [
            'room_type_id', 'id', 'hotel_id', 'name', 'slug', 'area', 'type', 'stars',
            'description', 'base_price', 'price', 'currency', 'max_adults', 'max_children',
            'breakfast_included', 'main_image', 'image',
            'amenities_list', 'amenitiesLeft', 'amenitiesRight',
            'reviews_count', 'rating_text', 'guests', 'is_bookable'
        ]
    
    def get_image(self, obj):
        return obj.main_image

    def get_amenities_list(self, obj):
        amenities = obj.amenities.all()
        return AmenitySerializer(amenities, many=True).data

    def _split_amenities(self, amenities):
        names = [am.name for am in amenities]
        mid = len(names) // 2 or 1
        return names[:mid], names[mid:]

    def get_amenitiesLeft(self, obj):
        amenities = obj.amenities.all()
        left, _ = self._split_amenities(amenities)
        return left

    def get_amenitiesRight(self, obj):
        amenities = obj.amenities.all()
        _, right = self._split_amenities(amenities)
        return right

    def get_reviews_count(self, obj):
        return Review.objects.filter(room_type_id=obj.room_type_id).count()

    def get_rating_text(self, obj):
        agg = Review.objects.filter(room_type_id=obj.room_type_id).aggregate(avg=Avg('rating'))
        avg = agg.get('avg')
        if avg:
            return f"{avg:.1f}/10"
        return None

    def get_guests(self, obj):
        if obj.max_children and obj.max_children > 0:
            return f"{obj.max_adults} adults, {obj.max_children} children"
        return f"{obj.max_adults} adults"

class RoomSerializer(serializers.ModelSerializer):
    id = serializers.IntegerField(source='room_id', read_only=True)
    room_type_id = serializers.IntegerField(write_only=True, required=False)
    feature = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    location = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    view = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    price_delta = serializers.DecimalField(required=False, allow_null=True, max_digits=6, decimal_places=2)
    image = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    room_type = serializers.SerializerMethodField()
    feature = serializers.SerializerMethodField()
    location = serializers.SerializerMethodField()
    view = serializers.SerializerMethodField()
    price_delta = serializers.SerializerMethodField()
    price_with_delta = serializers.SerializerMethodField()
    image = serializers.SerializerMethodField()
    
    class Meta:
        model = Room
        fields = [
            'room_id', 'id', 'room_type_id', 'room_type', 'room_number', 'floor', 'status',
            'feature', 'location', 'view', 'price_delta', 'price_with_delta', 'image',
        ]
        read_only_fields = ['room_id', 'id', 'room_type', 'price_with_delta']

    def validate(self, attrs):
        if self.instance is None and not attrs.get('room_type_id'):
            raise serializers.ValidationError({'room_type_id': 'This field is required.'})
        return attrs

    def _upsert_meta(self, room, validated_data):
        meta, _ = RoomMeta.objects.get_or_create(room=room)
        fields = ['feature', 'location', 'view', 'price_delta', 'image']
        for f in fields:
            if f not in validated_data:
                continue
            val = validated_data.get(f)
            if val is None:
                if f == 'price_delta':
                    val = 0
                else:
                    continue
            setattr(meta, f, val)
        meta.save()

    def create(self, validated_data):
        meta_fields = {k: validated_data.pop(k, None) for k in ['feature', 'location', 'view', 'price_delta', 'image']}
        room = super().create(validated_data)
        self._upsert_meta(room, meta_fields)
        return room

    def update(self, instance, validated_data):
        meta_fields = {k: validated_data.pop(k, None) for k in ['feature', 'location', 'view', 'price_delta', 'image']}
        room = super().update(instance, validated_data)
        self._upsert_meta(room, meta_fields)
        return room
    
    def get_room_type(self, obj):
        try:
            room_type = obj.room_type
            return RoomTypeSerializer(room_type).data
        except Exception:
            return None

    def _meta(self, obj):
        return getattr(obj, 'meta', None)

    def get_feature(self, obj):
        meta = self._meta(obj)
        return meta.feature if meta else None

    def get_location(self, obj):
        meta = self._meta(obj)
        return meta.location if meta else None

    def get_view(self, obj):
        meta = self._meta(obj)
        return meta.view if meta else None

    def get_price_delta(self, obj):
        meta = self._meta(obj)
        return meta.price_delta if meta else 0

    def get_price_with_delta(self, obj):
        meta = self._meta(obj)
        base_price = None
        try:
            base_price = Decimal(obj.room_type.base_price)
        except Exception:
            try:
                rt = RoomType.objects.get(room_type_id=obj.room_type_id)
                base_price = Decimal(rt.base_price)
            except Exception:
                base_price = None
        delta = Decimal(getattr(meta, 'price_delta', 0) or 0)
        if base_price is None:
            return None
        return base_price + delta

    def get_image(self, obj):
        meta = self._meta(obj)
        return meta.image if meta else None

class BookingSerializer(serializers.ModelSerializer):
    room_type = serializers.SerializerMethodField()
    room_type_id = serializers.IntegerField(write_only=True)
    user_id = serializers.IntegerField(read_only=True)
    can_cancel = serializers.SerializerMethodField()
    cancellable_until = serializers.SerializerMethodField()
    
    class Meta:
        model = Booking
        fields = [
            'booking_id', 'user_id', 'room_type', 'room_type_id', 'room_id',
            'guest_full_name', 'guest_email', 'guest_phone',
            'num_adults', 'num_children', 'check_in_date', 'check_out_date',
            'night_count', 'special_request', 'total_price', 'currency',
            'status', 'created_at'
            , 'can_cancel', 'cancellable_until'
        ]
        read_only_fields = ['user_id', 'created_at', 'booking_id', 'night_count', 'total_price']
    
    def get_room_type(self, obj):
        try:
            room_type = obj.room_type
            return RoomTypeSerializer(room_type).data
        except Exception:
            return None

    def get_cancellable_until(self, obj):
        if not obj.check_in_date:
            return None
        return (obj.check_in_date - timedelta(days=7)).isoformat()

    def get_can_cancel(self, obj):
        try:
            if not obj.check_in_date:
                return False
            today = timezone.now().date()
            return (obj.check_in_date - today).days >= 7 and obj.status != 'cancelled'
        except Exception:
            return False

class CartItemSerializer(serializers.ModelSerializer):
    room_type = serializers.SerializerMethodField(read_only=True)
    room = serializers.SerializerMethodField(read_only=True)
    booking_id = serializers.SerializerMethodField(read_only=True)
    booking_status = serializers.SerializerMethodField(read_only=True)
    booking_ref_id = serializers.PrimaryKeyRelatedField(
        source='booking_ref',
        queryset=Booking.objects.all(),
        write_only=True,
        required=False,
        allow_null=True,
    )
    room_type_id = serializers.PrimaryKeyRelatedField(
        source='room_type',
        queryset=RoomType.objects.all(),
        write_only=True,
        required=False,
        allow_null=True,
    )
    room_id = serializers.PrimaryKeyRelatedField(
        source='room',
        queryset=Room.objects.all(),
        write_only=True,
        required=False,
        allow_null=True,
    )
    user_id = serializers.IntegerField(read_only=True)

    class Meta:
        model = CartItem
        fields = [
            'cart_item_id', 'user_id',
            'room_type', 'room_type_id', 'room', 'room_id',
            'booking_id', 'booking_status', 'booking_ref_id',
            'guest_full_name', 'guest_email', 'guest_phone',
            'check_in_date', 'check_out_date',
            'num_adults', 'num_children',
            'special_request', 'price_snapshot', 'currency',
            'created_at',
        ]
        read_only_fields = ['cart_item_id', 'created_at', 'price_snapshot', 'room_type', 'room']

    def get_room_type(self, obj):
        if obj.room_type:
            return RoomTypeSerializer(obj.room_type).data
        return None

    def get_room(self, obj):
        if obj.room:
            return RoomSerializer(obj.room).data
        return None

    def _get_related_booking(self, obj):
        cached = getattr(obj, '_related_booking_cache', None)
        if cached is not None:
            return cached

        if getattr(obj, 'booking_ref_id', None):
            booking = getattr(obj, 'booking_ref', None)
            obj._related_booking_cache = booking
            return booking

        base_qs = Booking.objects.filter(
            user_id=obj.user_id,
            room_type_id=obj.room_type_id,
            check_in_date=obj.check_in_date,
            check_out_date=obj.check_out_date,
        )
        qs = base_qs
        if obj.room_id:
            qs = qs.filter(room_id=obj.room_id)
        booking = qs.order_by('-created_at', '-booking_id').first()
        if booking is None and obj.room_id:
            booking = base_qs.order_by('-created_at', '-booking_id').first()
        obj._related_booking_cache = booking
        return booking

    def get_booking_id(self, obj):
        booking = self._get_related_booking(obj)
        return booking.booking_id if booking else None

    def get_booking_status(self, obj):
        booking = self._get_related_booking(obj)
        return booking.status if booking else 'pending'

    def validate(self, attrs):
        request = self.context.get('request')
        user = getattr(request, 'user', None)
        profile = None
        if user and user.is_authenticated:
            try:
                profile = user.profile
            except UserProfile.DoesNotExist:
                profile = None

        if self.instance:
            attrs.setdefault('guest_full_name', self.instance.guest_full_name)
            attrs.setdefault('guest_email', self.instance.guest_email)
            attrs.setdefault('guest_phone', self.instance.guest_phone)

        booking_ref = attrs.get('booking_ref')
        if booking_ref and user and user.is_authenticated and booking_ref.user_id != user.id:
            raise serializers.ValidationError({'booking_ref_id': 'Booking does not belong to current user'})

        if not attrs.get('guest_full_name'):
            attrs['guest_full_name'] = (
                (getattr(profile, 'full_name', None) if profile else None)
                or (user.get_full_name() if user and user.is_authenticated else None)
                or (user.username if user and user.is_authenticated else None)
                or ""
            )
        if not attrs.get('guest_email'):
            attrs['guest_email'] = (user.email if user and user.is_authenticated else "") or ""
        if not attrs.get('guest_phone'):
            attrs['guest_phone'] = (getattr(profile, 'phone', None) if profile else "") or ""
        return attrs

class ReviewSerializer(serializers.ModelSerializer):
    room_type = serializers.SerializerMethodField()
    room_type_id = serializers.IntegerField(write_only=True, required=False, allow_null=True)
    user_id = serializers.IntegerField(read_only=True, required=False, allow_null=True)
    
    class Meta:
        model = Review
        fields = [
            'review_id', 'room_type', 'room_type_id', 'user_id',
            'guest_name', 'rating', 'content', 'created_at'
        ]
        read_only_fields = ['user_id', 'created_at', 'review_id']
    
    def get_room_type(self, obj):
        if obj.room_type_id:
            try:
                return RoomTypeSerializer(obj.room_type).data
            except Exception:
                return None
        return None


class RoomHousekeepingSerializer(serializers.ModelSerializer):
    room_id = serializers.IntegerField(write_only=True)
    room_number = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = RoomHousekeeping
        fields = ['id', 'room_id', 'room_number', 'status', 'note', 'updated_at']
        read_only_fields = ['id', 'room_number', 'updated_at']

    def get_room_number(self, obj):
        return getattr(obj.room, 'room_number', None)

    def create(self, validated_data):
        room_id = validated_data.pop('room_id')
        room = Room.objects.get(pk=room_id)
        obj, _ = RoomHousekeeping.objects.update_or_create(
            room=room, defaults=validated_data
        )
        return obj

    def to_representation(self, instance):
        data = super().to_representation(instance)
        data['room_id'] = instance.room_id
        data['room_type_id'] = getattr(instance.room, 'room_type_id', None)
        return data


class StaffPaymentSerializer(serializers.ModelSerializer):
    booking_id = serializers.IntegerField(write_only=True)
    guest_name = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = StaffPayment
        fields = [
            'id', 'booking_id', 'guest_name', 'method', 'amount', 'status',
            'note', 'paid_at', 'created_at'
        ]
        read_only_fields = ['id', 'guest_name', 'created_at']

    def get_guest_name(self, obj):
        return getattr(obj.booking, 'guest_full_name', None)

    def create(self, validated_data):
        booking_id = validated_data.pop('booking_id')
        booking = Booking.objects.get(pk=booking_id)
        obj, _ = StaffPayment.objects.update_or_create(
            booking=booking, defaults=validated_data
        )
        return obj

    def to_representation(self, instance):
        data = super().to_representation(instance)
        data['booking_id'] = instance.booking_id
        return data


class ServiceChargeSerializer(serializers.ModelSerializer):
    booking_id = serializers.IntegerField(write_only=True)
    guest_name = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = ServiceCharge
        fields = ['id', 'booking_id', 'guest_name', 'service_type', 'amount', 'note', 'created_at']
        read_only_fields = ['id', 'guest_name', 'created_at']

    def get_guest_name(self, obj):
        return getattr(obj.booking, 'guest_full_name', None)

    def to_representation(self, instance):
        data = super().to_representation(instance)
        data['booking_id'] = instance.booking_id
        return data


class GuestIdentitySerializer(serializers.ModelSerializer):
    booking_id = serializers.IntegerField(write_only=True)
    guest_name = serializers.SerializerMethodField(read_only=True)
    id_number = serializers.CharField(required=False, allow_blank=True, allow_null=True)

    class Meta:
        model = GuestIdentity
        fields = ['id', 'booking_id', 'guest_name', 'id_type', 'id_number', 'updated_at']
        read_only_fields = ['id', 'guest_name', 'updated_at']

    def get_guest_name(self, obj):
        return getattr(obj.booking, 'guest_full_name', None)

    def create(self, validated_data):
        booking_id = validated_data.pop('booking_id')
        booking = Booking.objects.get(pk=booking_id)
        obj, _ = GuestIdentity.objects.update_or_create(
            booking=booking, defaults=validated_data
        )
        return obj

    def to_representation(self, instance):
        data = super().to_representation(instance)
        data['booking_id'] = instance.booking_id
        return data


class AuditLogSerializer(serializers.ModelSerializer):
    actor_email = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = AuditLog
        fields = ['id', 'actor_email', 'module', 'action', 'target_id', 'detail', 'created_at']
        read_only_fields = ['id', 'actor_email', 'created_at']

    def get_actor_email(self, obj):
        return getattr(obj.actor, 'email', None)


class AddonSerializer(serializers.ModelSerializer):
    class Meta:
        model = Addon
        fields = ['id', 'name', 'type', 'pricing_model', 'price', 'currency', 'is_active', 'created_at']
        read_only_fields = ['id', 'created_at']


class RoomTypeAddonSerializer(serializers.ModelSerializer):
    addon = AddonSerializer(read_only=True)
    addon_id = serializers.IntegerField(write_only=True)
    room_type_id = serializers.IntegerField(write_only=True)

    class Meta:
        model = RoomTypeAddon
        fields = [
            'id', 'room_type_id', 'addon_id', 'addon',
            'is_active', 'inventory_type', 'total_quantity',
            'rule_type', 'rule_payload', 'created_at'
        ]
        read_only_fields = ['id', 'created_at', 'addon']


class BookingSessionSerializer(serializers.ModelSerializer):
    session_id = serializers.UUIDField(read_only=True)

    class Meta:
        model = BookingSession
        fields = [
            'session_id', 'user_id', 'room_type_id', 'room_id',
            'check_in_date', 'check_out_date', 'num_adults', 'num_children',
            'status', 'expires_at', 'created_at', 'updated_at'
        ]
        read_only_fields = ['created_at', 'updated_at', 'status']


class AddonHoldSerializer(serializers.ModelSerializer):
    class Meta:
        model = AddonHold
        fields = ['id', 'session_id', 'addon_id', 'room_type_id', 'room_id', 'qty', 'expires_at', 'created_at']
        read_only_fields = ['id', 'created_at']


class AddonEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = AddonEvent
        fields = [
            'id', 'session_id', 'user_id', 'addon_id', 'event_type',
            'room_type_id', 'room_id', 'check_in_date', 'check_out_date',
            'num_adults', 'num_children', 'payload', 'created_at'
        ]
        read_only_fields = ['id', 'created_at']


class BookingAddonSerializer(serializers.ModelSerializer):
    addon = AddonSerializer(read_only=True)

    class Meta:
        model = BookingAddon
        fields = ['id', 'booking_id', 'addon_id', 'addon', 'qty', 'unit_price', 'amount', 'created_at']
        read_only_fields = ['id', 'created_at', 'addon']


class SeasonalPricingSerializer(serializers.ModelSerializer):
    class Meta:
        model = SeasonalPricing
        fields = [
            'id', 'room_type_id', 'start_date', 'end_date',
            'price_override', 'price_multiplier', 'name', 'note',
            'is_active', 'created_at'
        ]
        read_only_fields = ['id', 'created_at']
