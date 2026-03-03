from rest_framework import viewsets, status, serializers
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.response import Response
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated, AllowAny, IsAuthenticatedOrReadOnly, IsAdminUser
from django.contrib.auth import authenticate
from rest_framework_simplejwt.tokens import RefreshToken
from .models import (
    RoomType, Room, Booking, Review, UserProfile, Amenity, CartItem, HotelProfile,
    RoomHousekeeping, StaffPayment, ServiceCharge, GuestIdentity,
    PaymentMethod, Invoice, Refund, Voucher, Promotion, CancellationPolicy, SystemConfig, AuditLog,
    Addon, BookingAddon, RoomTypeAddon, BookingSession, AddonHold, AddonEvent, AddonRecommendationCache,
    InventoryRoomTypeDate, SeasonalPricing
)
from .serializers import (
    AmenitySerializer, CartItemSerializer, HotelSerializer, HotelListSerializer, AdminUserSerializer,
    RoomHousekeepingSerializer, StaffPaymentSerializer, ServiceChargeSerializer, GuestIdentitySerializer,
    PaymentMethodSerializer, InvoiceSerializer, RefundSerializer, VoucherSerializer,
    PromotionSerializer, CancellationPolicySerializer, SystemConfigSerializer, AuditLogSerializer,
    AddonSerializer, RoomTypeAddonSerializer, BookingSessionSerializer, AddonHoldSerializer,
    AddonEventSerializer, BookingAddonSerializer, SeasonalPricingSerializer
)
from django.contrib.auth.models import User
from datetime import timedelta, date
import json
import uuid
from django.utils import timezone
from decimal import Decimal
from django.db.models import Sum, Count, Q, Value, DecimalField, IntegerField, Max, F, ExpressionWrapper
from django.db.models.functions import Coalesce
from django.db import transaction
from django.conf import settings

from ml.infer import load_artifacts, embed_session, assign_cluster, build_feature_vectors
from .serializers import (
    RoomTypeSerializer, RoomSerializer, BookingSerializer, 
    ReviewSerializer, UserSerializer
)

ADDON_MODEL_VERSION = "baseline-v1"
ADDON_HOLD_MINUTES = 10
ADDON_CACHE_SECONDS = 180
_ADDON_ARTIFACTS = None


def _cleanup_expired_holds():
    now = timezone.now()
    AddonHold.objects.filter(expires_at__lte=now).delete()


def _session_is_expired(session):
    if session.expires_at and session.expires_at <= timezone.now():
        return True
    return False


def _rule_allows_addon(room_type_id, check_out_date, rule_type, rule_payload):
    if not rule_type:
        return True
    if rule_type == "next_day_available":
        if not room_type_id or not check_out_date:
            return True
        try:
            inv = InventoryRoomTypeDate.objects.get(room_type_id=room_type_id, date=check_out_date)
            return not inv.stop_sell and (inv.available_rooms or 0) > 0
        except InventoryRoomTypeDate.DoesNotExist:
            return True
    return True


def _addon_availability(room_type_id, addon_id, check_out_date=None, session_id=None):
    _cleanup_expired_holds()
    mapping = RoomTypeAddon.objects.filter(
        room_type_id=room_type_id, addon_id=addon_id, is_active=True, addon__is_active=True
    ).first()
    if not mapping:
        return {"available": False, "reason": "not_supported", "remaining": 0}

    if mapping.inventory_type == "rule_limited":
        if not _rule_allows_addon(room_type_id, check_out_date, mapping.rule_type, mapping.rule_payload):
            return {"available": False, "reason": "rule_blocked", "remaining": 0}
        return {"available": True, "reason": "rule_ok", "remaining": None}

    if mapping.inventory_type == "unlimited":
        return {"available": True, "reason": "unlimited", "remaining": None}

    total_qty = mapping.total_quantity or 0
    agg_status = ['pending', 'confirmed', 'checked_in', 'completed']
    sold = BookingAddon.objects.filter(
        addon_id=addon_id,
        booking__room_type_id=room_type_id,
        booking__status__in=agg_status,
    ).aggregate(qty=Coalesce(Sum('qty'), Value(0)))['qty']
    holds_qs = AddonHold.objects.filter(
        addon_id=addon_id, room_type_id=room_type_id, expires_at__gt=timezone.now()
    )
    if session_id:
        holds_qs = holds_qs.exclude(session_id=session_id)
    held = holds_qs.aggregate(qty=Coalesce(Sum('qty'), Value(0)))['qty']
    remaining = max(total_qty - int(sold or 0) - int(held or 0), 0)
    return {"available": remaining > 0, "reason": "inventory", "remaining": remaining}


def _get_seasonal_price(room_type_id, target_date):
    if not target_date:
        return None
    qs = SeasonalPricing.objects.filter(
        room_type_id=room_type_id,
        is_active=True,
        start_date__lte=target_date,
        end_date__gte=target_date,
    ).order_by('-created_at')
    return qs.first()


def _guests_bucket(num_adults, num_children):
    guests = int(num_adults or 0) + int(num_children or 0)
    if guests <= 1:
        return 0
    if guests == 2:
        return 1
    if guests == 3:
        return 2
    return 3


def _price_band_from_room_type(room_type):
    if not room_type or room_type.base_price is None:
        return None
    price = float(room_type.base_price or 0)
    if price < 300000:
        return 0
    if price < 800000:
        return 1
    return 2


def _build_cache_key(prefix, parts):
    safe = ":".join([str(p) for p in parts if p is not None])
    return f"{prefix}:{safe}"


def _parse_date(value):
    if not value:
        return None
    try:
        return date.fromisoformat(value)
    except Exception:
        return None


def _load_addon_artifacts():
    global _ADDON_ARTIFACTS
    if _ADDON_ARTIFACTS is not None:
        return _ADDON_ARTIFACTS
    base_dir = getattr(settings, "BASE_DIR", None)
    if not base_dir:
        return None
    artifact_dir = str(base_dir / "ml" / "artifacts")
    _ADDON_ARTIFACTS = load_artifacts(artifact_dir)
    return _ADDON_ARTIFACTS

class RoomTypeViewSet(viewsets.ModelViewSet):
    queryset = RoomType.objects.all()
    serializer_class = RoomTypeSerializer
    permission_classes = [AllowAny]
    lookup_field = 'room_type_id'
    pagination_class = None

    def initial(self, request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        if request.method in ['POST', 'PUT', 'PATCH', 'DELETE']:
            if not _is_admin_user(request.user):
                raise PermissionDenied("Admin access required")
    
    @action(detail=False, methods=['get'])
    def search(self, request):
        query = request.query_params.get('q', '')
        room_types = RoomType.objects.filter(name__icontains=query, is_bookable=True)
        serializer = self.get_serializer(room_types, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['get'], url_path='rooms')
    def rooms(self, request, room_type_id=None):
        """Return available physical rooms belonging to this room type."""
        rooms = Room.objects.filter(room_type_id=room_type_id, status='available')
        serializer = RoomSerializer(rooms, many=True)
        return Response(serializer.data)

class RoomViewSet(viewsets.ModelViewSet):
    queryset = Room.objects.all()
    serializer_class = RoomSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]
    lookup_field = 'room_id'
    pagination_class = None
    
    def get_queryset(self):
        qs = super().get_queryset()
        # Public: only available
        if not self.request.user.is_authenticated:
            return qs.filter(status='available')
        # Authenticated (staff or normal) see all rooms
        return qs

    def update(self, request, *args, **kwargs):
        user = request.user
        if not user.is_authenticated:
            raise PermissionDenied("Authentication required")
        if _is_staff_user(user) and not _is_admin_user(user):
            # Staff only updates status
            allowed_fields = {'status'}
            if not set(request.data.keys()).issubset(allowed_fields):
                raise PermissionDenied("Staff can only update room status")
            instance = self.get_object()
            if instance.status == 'occupied' and request.data.get('status') == 'available':
                raise serializers.ValidationError({'status': 'Cannot set occupied room to available directly'})
        return super().update(request, *args, **kwargs)

    def partial_update(self, request, *args, **kwargs):
        return self.update(request, *args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        if not _is_admin_user(request.user):
            raise PermissionDenied("Admin access required")
        return super().destroy(request, *args, **kwargs)

    @action(detail=False, methods=['get'], permission_classes=[IsAdminUser])
    def stats(self, request):
        """Aggregate revenue and booking counts per physical room."""
        agg_status = ['confirmed', 'checked_in', 'completed']
        qs = Room.objects.annotate(
            booking_count=Coalesce(
                Count('booking', filter=Q(booking__status__in=agg_status)),
                Value(0, output_field=IntegerField()),
                output_field=IntegerField(),
            ),
            total_guests=Coalesce(
                Sum(
                    ExpressionWrapper(
                        F('booking__num_adults') + F('booking__num_children'),
                        output_field=IntegerField(),
                    ),
                    filter=Q(booking__status__in=agg_status),
                    output_field=IntegerField(),
                ),
                Value(0, output_field=IntegerField()),
                output_field=IntegerField(),
            ),
            total_revenue=Coalesce(
                Sum(
                    'booking__total_price',
                    filter=Q(booking__status__in=agg_status),
                    output_field=DecimalField(max_digits=12, decimal_places=2),
                ),
                Value(0, output_field=DecimalField(max_digits=12, decimal_places=2)),
                output_field=DecimalField(max_digits=12, decimal_places=2),
            ),
        ).values(
            'room_id',
            'room_number',
            'status',
            'room_type__room_type_id',
            'room_type__name',
            'room_type__hotel__name',
            'booking_count',
            'total_guests',
            'total_revenue',
        ).order_by('-total_revenue', '-booking_count', 'room_number')
        data = []
        for row in qs:
            data.append({
                'room_id': row['room_id'],
                'room_number': row['room_number'],
                'status': row['status'],
                'room_type_id': row['room_type__room_type_id'],
                'room_type_name': row['room_type__name'],
                'hotel_name': row['room_type__hotel__name'],
                'booking_count': row['booking_count'],
                'total_guests': row['total_guests'],
                'total_revenue': row['total_revenue'],
            })
        return Response(data)

class BookingViewSet(viewsets.ModelViewSet):
    serializer_class = BookingSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = 'booking_id'
    
    def get_queryset(self):
        user = self.request.user
        profile = getattr(user, 'profile', None)
        role = getattr(profile, 'role', None)
        if user.is_staff or role in ['staff', 'admin']:
            return Booking.objects.all()
        return Booking.objects.filter(user_id=user.id)
    
    def perform_create(self, serializer):
        # Calculate night_count
        check_in = serializer.validated_data['check_in_date']
        check_out = serializer.validated_data['check_out_date']
        today = timezone.now().date()
        if check_in < today:
            raise serializers.ValidationError({'check_in_date': 'Check-in date cannot be in the past'})
        if check_out <= check_in:
            raise serializers.ValidationError({'check_out_date': 'Check-out must be after check-in'})

        night_count = (check_out - check_in).days
        if night_count <= 0:
            night_count = 1
        
        # Calculate total_price: base + room delta (if any)
        room_type_id = serializer.validated_data['room_type_id']
        room_type = RoomType.objects.get(room_type_id=room_type_id)
        # Block booking if hotel inactive or not approved or room type not bookable
        hotel = room_type.hotel if hasattr(room_type, 'hotel') else None
        if hasattr(room_type, 'is_bookable') and room_type.is_bookable is False:
            raise serializers.ValidationError({'detail': 'Room type is not bookable'})
        if hotel and hasattr(hotel, 'is_active') and hotel.is_active is False:
            raise serializers.ValidationError({'detail': 'Hotel is not active'})
        if hotel and hasattr(hotel, 'is_approved') and hotel.is_approved is False:
            raise serializers.ValidationError({'detail': 'Hotel is not approved'})

        # Guest count validation
        num_adults = serializer.validated_data.get('num_adults') or 0
        num_children = serializer.validated_data.get('num_children') or 0
        max_adults = room_type.max_adults or 0
        max_children = room_type.max_children or 0
        total_allowed = max_adults + max_children
        if num_adults > max_adults:
            raise serializers.ValidationError({'num_adults': f'Max adults for this room is {max_adults}'})
        if (num_adults + num_children) > total_allowed:
            raise serializers.ValidationError({'detail': f'Total guests exceed limit {total_allowed}'})

        room_obj = None
        delta = Decimal('0')
        room_id = serializer.validated_data.get('room_id')
        if room_id:
            try:
                room_obj = Room.objects.get(pk=room_id, status='available')
                meta = getattr(room_obj, 'meta', None)
                delta_val = getattr(meta, 'price_delta', None)
                delta = Decimal(delta_val) if delta_val is not None else Decimal('0')
            except Room.DoesNotExist:
                room_obj = None
                delta = Decimal('0')
            if room_obj is None:
                raise serializers.ValidationError({'detail': 'Room not available'})
        else:
            # no specific room chosen: ensure there is availability in this room type
            if not Room.objects.filter(room_type_id=room_type_id, status='available').exists():
                raise serializers.ValidationError({'detail': 'No available room for this room type'})
        base_price = Decimal(room_type.base_price or 0)
        seasonal = _get_seasonal_price(room_type_id, check_in)
        if seasonal:
            if seasonal.price_override is not None:
                base_price = Decimal(seasonal.price_override)
            elif seasonal.price_multiplier is not None:
                base_price = base_price * Decimal(seasonal.price_multiplier)
        total_price = (base_price + delta) * night_count

        guest_full_name = serializer.validated_data.get('guest_full_name') or self.request.user.get_full_name() or self.request.user.username
        guest_email = serializer.validated_data.get('guest_email') or self.request.user.email
        # Try to pull phone from payload, then profile, else empty
        guest_phone = serializer.validated_data.get('guest_phone')
        if not guest_phone:
            profile = getattr(self.request.user, 'profile', None)
            guest_phone = getattr(profile, 'phone', None) or ''

        booking = serializer.save(
            user=self.request.user,
            room_type=room_type,
            room=room_obj,
            night_count=night_count,
            total_price=total_price,
            guest_full_name=guest_full_name,
            guest_email=guest_email,
            guest_phone=guest_phone,
            status='pending',
        )
        # Reserve physical room if selected
        if room_obj:
            try:
                room_obj.status = 'occupied'
                room_obj.save(update_fields=['status'])
            except Exception:
                pass

        booking_session_id = self.request.data.get('booking_session_id')
        selected_addons = self.request.data.get('selected_addons')
        selected_list = []
        if selected_addons:
            if isinstance(selected_addons, str):
                try:
                    selected_list = json.loads(selected_addons)
                except Exception:
                    selected_list = []
            elif isinstance(selected_addons, list):
                selected_list = selected_addons
        selected_map = {}
        for item in selected_list or []:
            try:
                addon_id = int(item.get('addon_id'))
                qty = int(item.get('qty') or 1)
                selected_map[addon_id] = max(qty, 1)
            except Exception:
                continue

        if booking_session_id:
            session = BookingSession.objects.filter(session_id=booking_session_id).first()
            if session:
                session.status = 'confirmed'
                session.save(update_fields=['status'])
                _cleanup_expired_holds()
                holds = AddonHold.objects.filter(session=session, expires_at__gt=timezone.now())
                if selected_map:
                    holds = holds.filter(addon_id__in=list(selected_map.keys()))
                for hold in holds:
                    addon = hold.addon
                    qty = selected_map.get(hold.addon_id, hold.qty or 1)
                    unit_price = addon.price
                    BookingAddon.objects.create(
                        booking=booking,
                        addon=addon,
                        qty=qty,
                        unit_price=unit_price,
                        amount=Decimal(unit_price) * qty,
                    )
                # Add any selected addons without holds
                if selected_map:
                    held_ids = set(holds.values_list('addon_id', flat=True))
                    for addon_id, qty in selected_map.items():
                        if addon_id in held_ids:
                            continue
                        addon = Addon.objects.filter(pk=addon_id, is_active=True).first()
                        if not addon:
                            continue
                        BookingAddon.objects.create(
                            booking=booking,
                            addon=addon,
                            qty=qty,
                            unit_price=addon.price,
                            amount=Decimal(addon.price) * qty,
                        )
                holds.delete()
                AddonEvent.objects.create(
                    session=session,
                    user=self.request.user,
                    event_type='booking_confirm',
                    room_type_id=booking.room_type_id,
                    room_id=booking.room_id,
                    check_in_date=booking.check_in_date,
                    check_out_date=booking.check_out_date,
                    num_adults=booking.num_adults,
                    num_children=booking.num_children,
                    payload={'booking_id': booking.booking_id},
                )
    
    @action(detail=False, methods=['get'])
    def my(self, request):
        bookings = Booking.objects.filter(user_id=request.user.id)
        serializer = self.get_serializer(bookings, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['post'], url_path='cancel')
    def cancel(self, request, booking_id=None):
        try:
            booking = Booking.objects.get(booking_id=booking_id)
        except Booking.DoesNotExist:
            return Response({'error': 'Booking not found'}, status=status.HTTP_404_NOT_FOUND)
        
        # Permission
        if (not _is_staff_user(request.user)) and (booking.user_id != request.user.id):
            return Response({'error': 'Not allowed'}, status=status.HTTP_403_FORBIDDEN)

        today = date.today()
        if booking.status in ['checked_in', 'completed', 'cancelled']:
            return Response({'error': 'Cannot cancel at this status'}, status=status.HTTP_400_BAD_REQUEST)

        # User cancellation rule: >= 24h before check-in
        if not _is_staff_user(request.user):
            if booking.check_in_date:
                diff = (booking.check_in_date - today).days
                if diff < 1:
                    return Response({'error': 'Cancellation window closed (<24h before check-in)'}, status=status.HTTP_400_BAD_REQUEST)
        else:
            # Staff cancellation rule: pending/confirmed and within 30 minutes after create OR >=24h before check-in
            if booking.status not in ['pending', 'confirmed']:
                return Response({'error': 'Staff can only cancel pending/confirmed'}, status=status.HTTP_400_BAD_REQUEST)
            allow = False
            if booking.created_at:
                created_at = booking.created_at
                if timezone.now() - created_at <= timedelta(minutes=30):
                    allow = True
            if booking.check_in_date:
                if (booking.check_in_date - today).days >= 1:
                    allow = True
            if not allow:
                return Response({'error': 'Staff cancellation window closed'}, status=status.HTTP_400_BAD_REQUEST)
        
        booking.status = 'cancelled'
        booking.save(update_fields=['status'])
        _log_action(request.user, 'booking', 'cancel', booking_id, f'status={booking.status}')
        return Response(self.get_serializer(booking).data)

    def perform_update(self, serializer):
        user = self.request.user
        instance = self.get_object()
        new_status = serializer.validated_data.get('status', instance.status)

        # User restrictions
        if not _is_staff_user(user):
            if instance.user_id != user.id:
                raise PermissionDenied("Not allowed")
            if 'status' in serializer.validated_data and serializer.validated_data['status'] != instance.status:
                raise PermissionDenied("Users cannot change booking status")
            if instance.status in ['checked_in', 'completed', 'cancelled']:
                raise serializers.ValidationError({'detail': 'Cannot update booking at this status'})
            # Only allow limited updates
            allowed_fields = {'special_request'}
            if not set(serializer.validated_data.keys()).issubset(allowed_fields):
                raise PermissionDenied("Users can only update special request")

        # Staff/Admin rules
        if instance.status in ['completed', 'cancelled']:
            raise serializers.ValidationError({'detail': 'Cannot update completed/cancelled booking'})
        if new_status == 'checked_in' and instance.status != 'confirmed':
            raise serializers.ValidationError({'status': 'Check-in only allowed for confirmed bookings'})
        if new_status == 'completed' and instance.status != 'checked_in':
            raise serializers.ValidationError({'status': 'Check-out only allowed for checked-in bookings'})

        # Room assignment change: ensure availability
        if 'room_id' in serializer.validated_data and serializer.validated_data['room_id']:
            room_id = serializer.validated_data['room_id']
            if not Room.objects.filter(pk=room_id, status='available').exists():
                raise serializers.ValidationError({'room_id': 'Room not available'})

        instance = serializer.save()
        new_status = serializer.validated_data.get('status')
        # If a booking with a specific room is cancelled, free up the room
        if instance.room_id:
            try:
                room = Room.objects.get(pk=instance.room_id)
                if new_status == 'cancelled':
                    room.status = 'available'
                elif new_status in ['pending', 'confirmed', 'checked_in']:
                    room.status = 'occupied'
                room.save(update_fields=['status'])
            except Room.DoesNotExist:
                pass
        _log_action(user, 'booking', 'update', instance.booking_id, f'status={new_status}')

    @action(detail=False, methods=['get'], url_path='stats-by-customer', permission_classes=[IsAdminUser])
    def stats_by_customer(self, request):
        """Aggregate booking count and revenue per customer (by guest_email/user)."""
        agg_status = ['confirmed', 'checked_in', 'completed']
        qs = (
            Booking.objects.values('user_id', 'guest_email', 'guest_full_name', 'guest_phone')
            .annotate(
                booking_count=Coalesce(
                    Count('booking_id', filter=Q(status__in=agg_status)),
                    Value(0, output_field=IntegerField()),
                    output_field=IntegerField(),
                ),
                total_revenue=Coalesce(
                    Sum(
                        'total_price',
                        filter=Q(status__in=agg_status),
                        output_field=DecimalField(max_digits=12, decimal_places=2),
                    ),
                    Value(0, output_field=DecimalField(max_digits=12, decimal_places=2)),
                    output_field=DecimalField(max_digits=12, decimal_places=2),
                ),
                last_booking=Max('created_at'),
            )
            .order_by('-booking_count', '-total_revenue', '-last_booking')
        )
        data = []
        for row in qs:
            data.append({
                'user_id': row['user_id'],
                'guest_email': row['guest_email'],
                'guest_full_name': row['guest_full_name'],
                'guest_phone': row['guest_phone'],
                'booking_count': row['booking_count'],
                'total_revenue': row['total_revenue'],
                'last_booking': row['last_booking'],
            })
        return Response(data)

class ReviewViewSet(viewsets.ModelViewSet):
    serializer_class = ReviewSerializer
    permission_classes = [AllowAny]
    lookup_field = 'review_id'
    
    def get_queryset(self):
        room_type_id = self.request.query_params.get('room_type')
        if room_type_id:
            return Review.objects.filter(room_type_id=room_type_id)
        return Review.objects.all()
    
    def perform_create(self, serializer):
        if self.request.user.is_authenticated:
            serializer.save(user=self.request.user, room_type_id=serializer.validated_data.get('room_type_id'))
        else:
            serializer.save(room_type_id=serializer.validated_data.get('room_type_id'))
    
    @action(detail=False, methods=['get'], url_path='room/(?P<room_type_id>[^/.]+)')
    def by_room(self, request, room_type_id=None):
        reviews = Review.objects.filter(room_type_id=room_type_id)
        serializer = self.get_serializer(reviews, many=True)
        return Response(serializer.data)

class AmenityViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Amenity.objects.all()
    serializer_class = AmenitySerializer
    permission_classes = [AllowAny]

    @action(detail=False, methods=['get'], permission_classes=[IsAdminUser])
    def stats(self, request):
        """Aggregate booking count by amenity name/type (dedup same description)."""
        agg_status = ['confirmed', 'checked_in', 'completed']
        qs = (
            Amenity.objects.values("name", "type")
            .annotate(
                booking_count=Coalesce(
                    Count(
                        "room_types__booking",
                        filter=Q(room_types__booking__status__in=agg_status),
                        distinct=True,
                    ),
                    Value(0, output_field=IntegerField()),
                    output_field=IntegerField(),
                )
            )
            .order_by("-booking_count", "name")
        )
        return Response(list(qs))


class AddonViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Addon.objects.filter(is_active=True)
    serializer_class = AddonSerializer
    permission_classes = [AllowAny]
    pagination_class = None

    @action(detail=False, methods=['get'])
    def available(self, request):
        room_type_id = request.query_params.get('room_type_id')
        if not room_type_id:
            return Response({'error': 'room_type_id is required'}, status=status.HTTP_400_BAD_REQUEST)
        session_id = request.query_params.get('session_id')
        check_out_date = _parse_date(request.query_params.get('check_out_date'))
        mappings = RoomTypeAddon.objects.filter(
            room_type_id=room_type_id, is_active=True, addon__is_active=True
        ).select_related('addon')
        result = []
        for mapping in mappings:
            avail = _addon_availability(room_type_id, mapping.addon_id, check_out_date, session_id)
            result.append({
                'addon': AddonSerializer(mapping.addon).data,
                'inventory_type': mapping.inventory_type,
                'total_quantity': mapping.total_quantity,
                'available': avail['available'],
                'remaining': avail['remaining'],
                'reason': avail['reason'],
            })
        return Response(result)

    @action(detail=False, methods=['get'], url_path='recommendations')
    def recommendations(self, request):
        room_type_id = request.query_params.get('room_type_id')
        if not room_type_id:
            return Response({'error': 'room_type_id is required'}, status=status.HTTP_400_BAD_REQUEST)
        session_id = request.query_params.get('session_id')
        selected_raw = request.query_params.get('selected')
        selected_ids = []
        if selected_raw:
            selected_ids = [int(x) for x in selected_raw.split(",") if x.strip().isdigit()]

        user_id = request.user.id if request.user.is_authenticated else None
        artifacts = _load_addon_artifacts()
        model_version = artifacts.get("version") if artifacts else ADDON_MODEL_VERSION
        cache_key = _build_cache_key(
            "addon_reco",
            [model_version, user_id, session_id, room_type_id, ",".join(map(str, selected_ids or []))]
        )
        now = timezone.now()
        cached = AddonRecommendationCache.objects.filter(cache_key=cache_key, expires_at__gt=now).first()
        if cached:
            return Response(cached.data)

        candidate_ids = []
        if artifacts:
            session_events = AddonEvent.objects.filter(session_id=session_id).order_by("created_at")
            last_event = None
            if not selected_ids:
                selected_set = set()
                for ev in session_events:
                    if ev.addon_id:
                        if ev.event_type in ["addon_select", "addon_qty_change"]:
                            selected_set.add(ev.addon_id)
                        elif ev.event_type == "addon_unselect":
                            selected_set.discard(ev.addon_id)
                    last_event = ev
                selected_ids = list(selected_set)
            else:
                last_event = session_events.last()

            num_adults = int(request.query_params.get("num_adults") or (last_event.num_adults if last_event else 1))
            num_children = int(request.query_params.get("num_children") or (last_event.num_children if last_event else 0))
            guests_bucket = _guests_bucket(num_adults, num_children)
            room_type = RoomType.objects.filter(id=room_type_id).first()
            price_band = _price_band_from_room_type(room_type)

            x_addon, x_context = build_feature_vectors(
                selected_ids,
                artifacts["feature_meta"],
                room_type_id=room_type_id,
                guests_bucket=guests_bucket,
                price_band=price_band,
            )
            emb = embed_session(artifacts["model"], x_addon, x_context)
            cluster_id = assign_cluster(artifacts["centroids"], emb) if emb is not None else None
            if cluster_id is not None:
                key = f"{cluster_id}:{room_type_id}"
                candidate_ids = artifacts["top_map"].get(key, [])

        if not candidate_ids:
            agg_status = ['confirmed', 'checked_in', 'completed']
            top_by_room = (
                BookingAddon.objects
                .filter(booking__room_type_id=room_type_id, booking__status__in=agg_status)
                .values('addon_id')
                .annotate(score=Coalesce(Sum('qty'), Value(0)))
                .order_by('-score')[:10]
            )
            top_room_ids = [row['addon_id'] for row in top_by_room]

            user_fav_ids = []
            if user_id:
                user_fav = (
                    BookingAddon.objects
                    .filter(booking__user_id=user_id, booking__status__in=agg_status)
                    .values('addon_id')
                    .annotate(score=Coalesce(Sum('qty'), Value(0)))
                    .order_by('-score')[:5]
                )
                user_fav_ids = [row['addon_id'] for row in user_fav]

            for aid in user_fav_ids + top_room_ids:
                if aid not in candidate_ids:
                    candidate_ids.append(aid)
            if not candidate_ids:
                candidate_ids = list(
                    RoomTypeAddon.objects.filter(room_type_id=room_type_id, is_active=True)
                    .values_list('addon_id', flat=True)[:10]
                )

        check_out_date = _parse_date(request.query_params.get('check_out_date'))
        user_pref_scores = {}
        if user_id:
            if artifacts and artifacts.get("user_pref"):
                prefs = artifacts["user_pref"].get(str(user_id), {})
                user_pref_scores = {int(k): float(v) for k, v in prefs.items()}
            else:
                agg_status = ['confirmed', 'checked_in', 'completed']
                prefs = (
                    BookingAddon.objects
                    .filter(booking__user_id=user_id, booking__status__in=agg_status)
                    .values('addon_id')
                    .annotate(score=Coalesce(Sum('qty'), Value(0)))
                )
                user_pref_scores = {row['addon_id']: float(row['score'] or 0) for row in prefs}

        result = []
        for addon_id in candidate_ids:
            if addon_id in selected_ids:
                continue
            avail = _addon_availability(room_type_id, addon_id, check_out_date, session_id)
            if not avail['available']:
                continue
            addon = Addon.objects.filter(pk=addon_id, is_active=True).first()
            if not addon:
                continue
            pref_score = user_pref_scores.get(addon_id, 0)
            result.append({
                'addon': AddonSerializer(addon).data,
                'score': pref_score,
                'available': avail['available'],
                'remaining': avail['remaining'],
            })

        result.sort(key=lambda x: (x.get('score') or 0), reverse=True)

        data = {'recommendations': result}
        AddonRecommendationCache.objects.create(
            cache_key=cache_key,
            model_version=model_version,
            data=data,
            expires_at=now + timedelta(seconds=ADDON_CACHE_SECONDS),
        )
        return Response(data)


class RoomTypeAddonViewSet(viewsets.ModelViewSet):
    queryset = RoomTypeAddon.objects.select_related('addon', 'room_type').all()
    serializer_class = RoomTypeAddonSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = None

    def initial(self, request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        if request.method in ['POST', 'PUT', 'PATCH', 'DELETE']:
            if not _is_admin_user(request.user):
                raise PermissionDenied("Admin access required")


class SeasonalPricingViewSet(viewsets.ModelViewSet):
    queryset = SeasonalPricing.objects.all().order_by('-created_at')
    serializer_class = SeasonalPricingSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = None

    def initial(self, request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        if request.method in ['POST', 'PUT', 'PATCH', 'DELETE']:
            if not _is_admin_user(request.user):
                raise PermissionDenied("Admin access required")


class BookingSessionViewSet(viewsets.ModelViewSet):
    queryset = BookingSession.objects.all()
    serializer_class = BookingSessionSerializer
    permission_classes = [AllowAny]
    lookup_field = 'session_id'
    pagination_class = None

    def create(self, request, *args, **kwargs):
        session = BookingSession(
            session_id=uuid.uuid4(),
            user=request.user if request.user.is_authenticated else None,
            room_type_id=request.data.get('room_type_id'),
            room_id=request.data.get('room_id'),
            check_in_date=request.data.get('check_in_date'),
            check_out_date=request.data.get('check_out_date'),
            num_adults=request.data.get('num_adults') or 1,
            num_children=request.data.get('num_children') or 0,
            expires_at=timezone.now() + timedelta(minutes=30),
        )
        session.save()
        return Response(self.get_serializer(session).data, status=status.HTTP_201_CREATED)

    def update(self, request, *args, **kwargs):
        session = self.get_object()
        if session.user_id and request.user.is_authenticated and session.user_id != request.user.id:
            raise PermissionDenied("Not allowed")
        if _session_is_expired(session):
            session.status = 'expired'
            session.save(update_fields=['status'])
            return Response({'error': 'Session expired'}, status=status.HTTP_400_BAD_REQUEST)
        return super().update(request, *args, **kwargs)


class AddonEventViewSet(viewsets.ModelViewSet):
    queryset = AddonEvent.objects.all()
    serializer_class = AddonEventSerializer
    permission_classes = [AllowAny]
    pagination_class = None

    def create(self, request, *args, **kwargs):
        session_id = request.data.get('session_id')
        if not session_id:
            return Response({'error': 'session_id is required'}, status=status.HTTP_400_BAD_REQUEST)
        session = BookingSession.objects.filter(session_id=session_id).first()
        if not session:
            return Response({'error': 'Session not found'}, status=status.HTTP_404_NOT_FOUND)
        if _session_is_expired(session):
            session.status = 'expired'
            session.save(update_fields=['status'])
            return Response({'error': 'Session expired'}, status=status.HTTP_400_BAD_REQUEST)

        event_type = request.data.get('event_type')
        addon_id = request.data.get('addon_id')
        qty = int(request.data.get('qty') or 1)
        room_type_id = request.data.get('room_type_id') or session.room_type_id
        room_id = request.data.get('room_id') or session.room_id

        with transaction.atomic():
            event = AddonEvent.objects.create(
                session=session,
                user=request.user if request.user.is_authenticated else None,
                addon_id=addon_id,
                event_type=event_type,
                room_type_id=room_type_id,
                room_id=room_id,
                check_in_date=request.data.get('check_in_date') or session.check_in_date,
                check_out_date=request.data.get('check_out_date') or session.check_out_date,
                num_adults=request.data.get('num_adults') or session.num_adults,
                num_children=request.data.get('num_children') or session.num_children,
                payload=request.data.get('payload'),
            )

            if event_type in ['addon_select', 'addon_qty_change'] and addon_id:
                expires_at = timezone.now() + timedelta(minutes=ADDON_HOLD_MINUTES)
                AddonHold.objects.update_or_create(
                    session=session,
                    addon_id=addon_id,
                    defaults={
                        'room_type_id': room_type_id,
                        'room_id': room_id,
                        'qty': qty,
                        'expires_at': expires_at,
                    }
                )
            elif event_type == 'addon_unselect' and addon_id:
                AddonHold.objects.filter(session=session, addon_id=addon_id).delete()
            elif event_type == 'booking_confirm':
                session.status = 'confirmed'
                session.save(update_fields=['status'])

        return Response(self.get_serializer(event).data, status=status.HTTP_201_CREATED)

class CartItemViewSet(viewsets.ModelViewSet):
    serializer_class = CartItemSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = 'cart_item_id'

    def get_queryset(self):
        return CartItem.objects.filter(user_id=self.request.user.id)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)
    pagination_class = None  # return full list for filters

    def _cancel_related_booking(self, cart_item):
        qs = Booking.objects.filter(
            user_id=cart_item.user_id,
            room_type_id=cart_item.room_type_id,
            check_in_date=cart_item.check_in_date,
            check_out_date=cart_item.check_out_date,
            status__in=['pending', 'confirmed'],
        )
        if cart_item.room_id:
            qs = qs.filter(room_id=cart_item.room_id)
        booking = qs.order_by('-created_at', '-booking_id').first()
        if not booking:
            return None
        booking.status = 'cancelled'
        booking.save(update_fields=['status'])
        # Free room if assigned
        if booking.room_id:
            try:
                room = Room.objects.get(pk=booking.room_id)
                room.status = 'available'
                room.save(update_fields=['status'])
            except Exception:
                pass
        _log_action(self.request.user, 'booking', 'cancel', booking.booking_id, 'source=cart')
        return booking

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        try:
            self._cancel_related_booking(instance)
        except Exception:
            pass
        return super().destroy(request, *args, **kwargs)

class HotelViewSet(viewsets.ModelViewSet):
    queryset = HotelProfile.objects.all()
    permission_classes = [AllowAny]
    lookup_field = 'id'
    pagination_class = None

    def get_serializer_class(self):
        if self.action in ['list']:
            return HotelListSerializer
        return HotelSerializer

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        if not user.is_authenticated:
            return qs.filter(is_active=True, is_approved=True)
        if _is_admin_user(user) or _is_staff_user(user):
            return qs
        return qs.filter(is_active=True, is_approved=True)

    def initial(self, request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        if request.method in ['POST', 'PUT', 'PATCH', 'DELETE']:
            if not _is_admin_user(request.user):
                raise PermissionDenied("Admin access required")

class UserAdminViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all()
    serializer_class = AdminUserSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = 'id'
    pagination_class = None

    def initial(self, request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        if not _is_admin_user(request.user):
            raise PermissionDenied("Admin access required")

    def perform_create(self, serializer):
        user = serializer.save()
        _log_action(self.request.user, 'users', 'create', user.id, f'email={user.email}')

    def perform_update(self, serializer):
        user = serializer.save()
        _log_action(self.request.user, 'users', 'update', user.id, f'email={user.email}')

    def destroy(self, request, *args, **kwargs):
        obj = self.get_object()
        if obj.id == request.user.id:
            raise serializers.ValidationError({'detail': 'Admin cannot delete self'})
        _log_action(request.user, 'users', 'delete', obj.id, f'email={obj.email}')
        return super().destroy(request, *args, **kwargs)


def _is_staff_user(user):
    profile = getattr(user, 'profile', None)
    role = getattr(profile, 'role', None)
    return bool(user and user.is_authenticated and (user.is_staff or user.is_superuser or role in ['staff', 'admin']))


def _is_admin_user(user):
    profile = getattr(user, 'profile', None)
    role = getattr(profile, 'role', None)
    return bool(user and user.is_authenticated and (user.is_superuser or role == 'admin'))


def _log_action(user, module, action, target_id=None, detail=None):
    try:
        AuditLog.objects.create(
            actor=user if user and user.is_authenticated else None,
            module=module,
            action=action,
            target_id=str(target_id) if target_id is not None else None,
            detail=detail,
        )
    except Exception:
        pass


class RoomHousekeepingViewSet(viewsets.ModelViewSet):
    serializer_class = RoomHousekeepingSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = None

    def initial(self, request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        if not _is_staff_user(request.user):
            raise PermissionDenied("Staff access required")

    def get_queryset(self):
        if not _is_staff_user(self.request.user):
            return RoomHousekeeping.objects.none()
        qs = RoomHousekeeping.objects.select_related('room').all()
        room_id = self.request.query_params.get('room_id')
        if room_id:
            qs = qs.filter(room_id=room_id)
        return qs


class StaffPaymentViewSet(viewsets.ModelViewSet):
    serializer_class = StaffPaymentSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = None

    def initial(self, request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        if not _is_staff_user(request.user):
            raise PermissionDenied("Staff access required")

    def get_queryset(self):
        if not _is_staff_user(self.request.user):
            return StaffPayment.objects.none()
        qs = StaffPayment.objects.select_related('booking').all()
        booking_id = self.request.query_params.get('booking_id')
        if booking_id:
            qs = qs.filter(booking_id=booking_id)
        return qs

    def perform_create(self, serializer):
        instance = serializer.save()
        if instance.status == 'paid' and instance.paid_at is None:
            instance.paid_at = timezone.now()
            instance.save(update_fields=['paid_at'])
        _log_action(self.request.user, 'payments', 'create', instance.id, f'booking_id={instance.booking_id}, status={instance.status}')

    def perform_update(self, serializer):
        instance = serializer.save()
        if instance.status == 'paid' and instance.paid_at is None:
            instance.paid_at = timezone.now()
            instance.save(update_fields=['paid_at'])
        _log_action(self.request.user, 'payments', 'update', instance.id, f'booking_id={instance.booking_id}, status={instance.status}')


class ServiceChargeViewSet(viewsets.ModelViewSet):
    serializer_class = ServiceChargeSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = None

    def initial(self, request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        if not _is_staff_user(request.user):
            raise PermissionDenied("Staff access required")

    def get_queryset(self):
        if not _is_staff_user(self.request.user):
            return ServiceCharge.objects.none()
        qs = ServiceCharge.objects.select_related('booking').all().order_by('-created_at')
        booking_id = self.request.query_params.get('booking_id')
        if booking_id:
            qs = qs.filter(booking_id=booking_id)
        return qs

    def perform_create(self, serializer):
        charge = serializer.save()
        try:
            booking = charge.booking
            booking.total_price = (booking.total_price or 0) + (charge.amount or 0)
            booking.save(update_fields=['total_price'])
        except Exception:
            pass


class GuestIdentityViewSet(viewsets.ModelViewSet):
    serializer_class = GuestIdentitySerializer
    permission_classes = [IsAuthenticated]
    pagination_class = None

    def initial(self, request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        if not _is_staff_user(request.user):
            raise PermissionDenied("Staff access required")

    def get_queryset(self):
        if not _is_staff_user(self.request.user):
            return GuestIdentity.objects.none()
        qs = GuestIdentity.objects.select_related('booking').all()
        booking_id = self.request.query_params.get('booking_id')
        if booking_id:
            qs = qs.filter(booking_id=booking_id)
        return qs


class PaymentMethodViewSet(viewsets.ModelViewSet):
    queryset = PaymentMethod.objects.all().order_by('name')
    serializer_class = PaymentMethodSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = None

    def initial(self, request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        if not _is_admin_user(request.user):
            raise PermissionDenied("Admin access required")


class InvoiceViewSet(viewsets.ModelViewSet):
    queryset = Invoice.objects.select_related('booking').all().order_by('-issued_at')
    serializer_class = InvoiceSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = None

    def initial(self, request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        if not _is_admin_user(request.user):
            raise PermissionDenied("Admin access required")


class RefundViewSet(viewsets.ModelViewSet):
    queryset = Refund.objects.select_related('booking').all().order_by('-created_at')
    serializer_class = RefundSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = None

    def initial(self, request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        if request.method in ['POST'] and _is_staff_user(request.user) and not _is_admin_user(request.user):
            return
        if not _is_admin_user(request.user):
            raise PermissionDenied("Admin access required")

    def perform_create(self, serializer):
        instance = serializer.save()
        if _is_staff_user(self.request.user) and not _is_admin_user(self.request.user):
            instance.status = 'pending'
            instance.save(update_fields=['status'])
        _log_action(self.request.user, 'refunds', 'create', instance.id, f'booking_id={instance.booking_id}, status={instance.status}')

    def perform_update(self, serializer):
        if not _is_admin_user(self.request.user):
            raise PermissionDenied("Admin access required")
        instance = serializer.save()
        _log_action(self.request.user, 'refunds', 'update', instance.id, f'booking_id={instance.booking_id}, status={instance.status}')


class VoucherViewSet(viewsets.ModelViewSet):
    queryset = Voucher.objects.all().order_by('-start_date', '-id')
    serializer_class = VoucherSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = None

    def initial(self, request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        if not _is_admin_user(request.user):
            raise PermissionDenied("Admin access required")


class PromotionViewSet(viewsets.ModelViewSet):
    queryset = Promotion.objects.all().order_by('-start_date', '-id')
    serializer_class = PromotionSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = None

    def initial(self, request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        if not _is_admin_user(request.user):
            raise PermissionDenied("Admin access required")


class CancellationPolicyViewSet(viewsets.ModelViewSet):
    queryset = CancellationPolicy.objects.all().order_by('-id')
    serializer_class = CancellationPolicySerializer
    permission_classes = [IsAuthenticated]
    pagination_class = None

    def initial(self, request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        if not _is_admin_user(request.user):
            raise PermissionDenied("Admin access required")


class SystemConfigViewSet(viewsets.ModelViewSet):
    queryset = SystemConfig.objects.all().order_by('key')
    serializer_class = SystemConfigSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = None

    def initial(self, request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        if not _is_admin_user(request.user):
            raise PermissionDenied("Admin access required")


class AdminReportViewSet(viewsets.ViewSet):
    permission_classes = [IsAuthenticated]
    pagination_class = None

    def list(self, request):
        if not _is_admin_user(request.user):
            raise PermissionDenied("Admin access required")
        agg_status = ['confirmed', 'checked_in', 'completed']
        total_bookings = Booking.objects.count()
        total_revenue = Booking.objects.filter(status__in=agg_status).aggregate(
            total=Coalesce(Sum('total_price', output_field=DecimalField(max_digits=12, decimal_places=2)), Value(0))
        )['total']

        # Revenue by month (last 12 months)
        today = timezone.now().date()
        start_month = (today.replace(day=1) - timedelta(days=365)).replace(day=1)
        revenue_by_month = []
        month_cursor = start_month
        for _ in range(12):
            month_key = month_cursor.strftime("%Y-%m")
            month_sum = Booking.objects.filter(
                status__in=agg_status,
                check_in_date__year=month_cursor.year,
                check_in_date__month=month_cursor.month,
            ).aggregate(total=Coalesce(Sum('total_price'), Value(0)))['total']
            revenue_by_month.append({'month': month_key, 'revenue': month_sum})
            next_month = (month_cursor.replace(day=28) + timedelta(days=4)).replace(day=1)
            month_cursor = next_month

        # Occupancy rate for last 30 days
        total_rooms = Room.objects.count() or 1
        start_date = today - timedelta(days=30)
        nights = Booking.objects.filter(
            status__in=agg_status, check_in_date__gte=start_date
        ).aggregate(total=Coalesce(Sum('night_count'), Value(0)))['total']
        occupancy_rate = float(nights) / float(total_rooms * 30)

        top_rooms = (
            Booking.objects.filter(status__in=agg_status)
            .values('room_type__name')
            .annotate(count=Count('booking_id'))
            .order_by('-count')[:5]
        )
        return Response({
            'total_bookings': total_bookings,
            'total_revenue': total_revenue,
            'revenue_by_month': revenue_by_month,
            'occupancy_rate_30d': occupancy_rate,
            'top_room_types': list(top_rooms),
        })


class AuditLogViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = AuditLog.objects.all().order_by('-created_at')
    serializer_class = AuditLogSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = None

    def initial(self, request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        if not _is_admin_user(request.user):
            raise PermissionDenied("Admin access required")

# Auth Views
@api_view(['POST'])
@permission_classes([AllowAny])
def register(request):
    email = request.data.get('email')
    password = request.data.get('password')
    password_confirm = request.data.get('password_confirm')
    full_name = request.data.get('full_name', '')
    
    if not email or not password:
        return Response(
            {'error': 'Email and password are required'}, 
            status=status.HTTP_400_BAD_REQUEST
        )
    
    if password != password_confirm:
        return Response(
            {'error': 'Passwords do not match'}, 
            status=status.HTTP_400_BAD_REQUEST
        )
    
    if User.objects.filter(username=email).exists():
        return Response(
            {'error': 'User with this email already exists'}, 
            status=status.HTTP_400_BAD_REQUEST
        )
    
    # Create Django User
    user = User.objects.create_user(
        username=email,
        email=email,
        password=password,
        first_name=full_name or email.split('@')[0]
    )
    
    # Note: UserProfile in MySQL users table will be created separately
    # or can be synced later if needed
    refresh = RefreshToken.for_user(user)
    
    return Response({
        'access': str(refresh.access_token),
        'refresh': str(refresh),
        'user': UserSerializer(user).data
    }, status=status.HTTP_201_CREATED)

@api_view(['POST'])
@permission_classes([AllowAny])
def login_view(request):
    username = request.data.get('email')  # Use email as username
    password = request.data.get('password')
    
    if not username or not password:
        return Response(
            {'error': 'Email and password are required'}, 
            status=status.HTTP_400_BAD_REQUEST
        )
    
    if not User.objects.filter(username=username).exists():
        return Response(
            {'error': 'Invalid credentials'},
            status=status.HTTP_401_UNAUTHORIZED
        )

    user = authenticate(username=username, password=password)
    if user:
        profile = getattr(user, 'profile', None) or UserProfile.objects.filter(user_id=user.id).first()
        if profile and getattr(profile, 'status', 'active') == 'locked':
            return Response(
                {'error': 'Account is locked'},
                status=status.HTTP_403_FORBIDDEN
            )
        refresh = RefreshToken.for_user(user)
        return Response({
            'access': str(refresh.access_token),
            'refresh': str(refresh),
            'user': UserSerializer(user).data
        })
    else:
        return Response(
            {'error': 'Invalid credentials'}, 
            status=status.HTTP_401_UNAUTHORIZED
        )

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def me(request):
    return Response(UserSerializer(request.user).data)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def logout_view(request):
    return Response({'message': 'Logged out successfully'})
