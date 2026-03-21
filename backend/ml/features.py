from datetime import timedelta
from decimal import Decimal
import math

import numpy as np
from django.utils import timezone


COMPLETED_BOOKING_STATUSES = ("confirmed", "checked_in", "completed")
RATE_FEATURE_NAMES = {"addon_attach_rate", "cancellation_rate"}
LOG_FEATURE_NAMES = {
    "bookings_count",
    "total_spend",
    "avg_stay_nights",
    "addon_qty_total",
    "session_frequency_30d",
    "addon_view_count",
}
BEHAVIOR_FEATURE_NAMES = [
    "bookings_count",
    "total_spend",
    "avg_stay_nights",
    "addon_attach_rate",
    "addon_qty_total",
    "cancellation_rate",
    "session_frequency_30d",
    "addon_view_count",
]


def empty_behavior_stats():
    return {
        "bookings_count": 0.0,
        "completed_bookings_count": 0.0,
        "cancelled_bookings_count": 0.0,
        "total_spend": 0.0,
        "avg_stay_nights": 0.0,
        "addon_booking_count": 0.0,
        "addon_qty_total": 0.0,
        "session_frequency_30d": 0.0,
        "addon_view_count": 0.0,
    }


def _as_of_or_now(as_of=None):
    return as_of or timezone.now()


def _safe_float(value):
    try:
        return float(value or 0)
    except (TypeError, ValueError):
        return 0.0


def _window_start(as_of, lookback_days):
    return as_of - timedelta(days=max(int(lookback_days or 30), 1))


def _stay_nights_from_session(session):
    if not session or not session.check_in_date or not session.check_out_date:
        return 0.0
    try:
        return float(max((session.check_out_date - session.check_in_date).days, 0))
    except Exception:
        return 0.0


def collect_user_behavior_stats(user_id, as_of=None, lookback_days=30):
    from django.db.models import Avg, Count, DecimalField, FloatField, Sum, Value
    from django.db.models.functions import Coalesce
    from api.models import AddonEvent, Booking, BookingAddon, BookingSession

    stats = empty_behavior_stats()
    if not user_id:
        return stats

    as_of = _as_of_or_now(as_of)
    booking_scope = Booking.objects.filter(user_id=user_id, created_at__lt=as_of)
    completed_scope = booking_scope.filter(status__in=COMPLETED_BOOKING_STATUSES)

    stats["bookings_count"] = float(booking_scope.count())
    stats["completed_bookings_count"] = float(completed_scope.count())
    stats["cancelled_bookings_count"] = float(booking_scope.filter(status="cancelled").count())

    booking_agg = completed_scope.aggregate(
        total_spend=Coalesce(
            Sum("total_price"),
            Value(Decimal("0.00"), output_field=DecimalField(max_digits=12, decimal_places=2)),
        ),
        avg_stay_nights=Coalesce(Avg("night_count"), Value(0.0, output_field=FloatField())),
    )
    stats["total_spend"] = _safe_float(booking_agg.get("total_spend"))
    stats["avg_stay_nights"] = _safe_float(booking_agg.get("avg_stay_nights"))

    addon_agg = (
        BookingAddon.objects
        .filter(booking__user_id=user_id, booking__status__in=COMPLETED_BOOKING_STATUSES, booking__created_at__lt=as_of)
        .aggregate(
            addon_booking_count=Count("booking_id", distinct=True),
            addon_qty_total=Coalesce(Sum("qty"), Value(0)),
        )
    )
    stats["addon_booking_count"] = _safe_float(addon_agg.get("addon_booking_count"))
    stats["addon_qty_total"] = _safe_float(addon_agg.get("addon_qty_total"))

    window_start = _window_start(as_of, lookback_days)
    stats["session_frequency_30d"] = float(
        BookingSession.objects.filter(user_id=user_id, created_at__gte=window_start, created_at__lt=as_of).count()
    )
    stats["addon_view_count"] = float(
        AddonEvent.objects.filter(
            user_id=user_id,
            event_type="addon_view",
            created_at__gte=window_start,
            created_at__lt=as_of,
        ).count()
    )
    return stats


def collect_session_behavior_stats(session_id, as_of=None, lookback_days=30):
    from api.models import AddonEvent, BookingSession

    stats = empty_behavior_stats()
    if not session_id:
        return stats

    as_of = _as_of_or_now(as_of)
    session = BookingSession.objects.filter(session_id=session_id).first()
    if not session:
        return stats

    window_start = _window_start(as_of, lookback_days)
    event_scope = AddonEvent.objects.filter(session_id=session_id, created_at__lt=as_of)
    stats["session_frequency_30d"] = 1.0 if session.created_at and session.created_at >= window_start else 0.0
    stats["addon_view_count"] = float(event_scope.filter(event_type="addon_view").count())
    stats["avg_stay_nights"] = _stay_nights_from_session(session)
    return stats


def merge_behavior_stats(primary_stats, secondary_stats):
    merged = empty_behavior_stats()
    primary = primary_stats or {}
    secondary = secondary_stats or {}
    for key in merged.keys():
        if key in {"session_frequency_30d", "addon_view_count"}:
            merged[key] = _safe_float(primary.get(key)) + _safe_float(secondary.get(key))
            continue
        primary_value = _safe_float(primary.get(key))
        merged[key] = primary_value if primary_value > 0 else _safe_float(secondary.get(key))
    return merged


def build_behavior_stats(user_id=None, session_id=None, as_of=None, lookback_days=30):
    user_stats = collect_user_behavior_stats(user_id, as_of=as_of, lookback_days=lookback_days)
    session_stats = collect_session_behavior_stats(session_id, as_of=as_of, lookback_days=lookback_days)
    return merge_behavior_stats(user_stats, session_stats)


def behavior_feature_map(stats):
    raw = stats or {}
    bookings_count = max(_safe_float(raw.get("bookings_count")), 0.0)
    completed_bookings_count = max(_safe_float(raw.get("completed_bookings_count")), 0.0)
    cancelled_bookings_count = max(_safe_float(raw.get("cancelled_bookings_count")), 0.0)
    total_spend = max(_safe_float(raw.get("total_spend")), 0.0)
    avg_stay_nights = max(_safe_float(raw.get("avg_stay_nights")), 0.0)
    addon_booking_count = max(_safe_float(raw.get("addon_booking_count")), 0.0)
    addon_qty_total = max(_safe_float(raw.get("addon_qty_total")), 0.0)
    session_frequency_30d = max(_safe_float(raw.get("session_frequency_30d")), 0.0)
    addon_view_count = max(_safe_float(raw.get("addon_view_count")), 0.0)

    addon_attach_rate = 0.0
    if completed_bookings_count > 0:
        addon_attach_rate = min(addon_booking_count / completed_bookings_count, 1.0)

    cancellation_rate = 0.0
    if bookings_count > 0:
        cancellation_rate = min(cancelled_bookings_count / bookings_count, 1.0)

    return {
        "bookings_count": bookings_count,
        "total_spend": total_spend,
        "avg_stay_nights": avg_stay_nights,
        "addon_attach_rate": addon_attach_rate,
        "addon_qty_total": addon_qty_total,
        "cancellation_rate": cancellation_rate,
        "session_frequency_30d": session_frequency_30d,
        "addon_view_count": addon_view_count,
    }


def _transform_value(name, value):
    value = max(_safe_float(value), 0.0)
    if name in LOG_FEATURE_NAMES:
        return math.log1p(value)
    if name in RATE_FEATURE_NAMES:
        return min(value, 1.0)
    return value


def fit_numeric_scaler(records, feature_names=None):
    feature_names = feature_names or BEHAVIOR_FEATURE_NAMES
    if not records:
        means = [0.0 for _ in feature_names]
        stds = [1.0 for _ in feature_names]
        return {"feature_names": feature_names, "means": means, "stds": stds}

    matrix = []
    for record in records:
        feature_map = behavior_feature_map(record.get("behavior_stats"))
        matrix.append([_transform_value(name, feature_map.get(name)) for name in feature_names])

    data = np.array(matrix, dtype=np.float32)
    means = data.mean(axis=0)
    stds = data.std(axis=0)
    stds = np.where(stds < 1e-6, 1.0, stds)
    return {
        "feature_names": list(feature_names),
        "means": means.astype(float).tolist(),
        "stds": stds.astype(float).tolist(),
    }


def build_numeric_vector(stats, scaler_meta=None):
    if not scaler_meta:
        return np.zeros(0, dtype=np.float32)

    feature_names = scaler_meta.get("feature_names") or BEHAVIOR_FEATURE_NAMES
    means = np.array(scaler_meta.get("means") or [0.0 for _ in feature_names], dtype=np.float32)
    stds = np.array(scaler_meta.get("stds") or [1.0 for _ in feature_names], dtype=np.float32)
    stds = np.where(stds < 1e-6, 1.0, stds)

    feature_map = behavior_feature_map(stats)
    values = np.array(
        [_transform_value(name, feature_map.get(name)) for name in feature_names],
        dtype=np.float32,
    )
    return (values - means) / stds
