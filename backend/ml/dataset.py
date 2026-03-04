from collections import Counter
from typing import Dict, List, Tuple

import numpy as np

from api.models import AddonEvent, BookingSession, RoomType


END_SESSION_STATUSES = {"confirmed", "cancelled", "expired"}
EVENT_SELECT = {"addon_select", "addon_qty_change"}
EVENT_UNSELECT = {"addon_unselect"}


def _final_addons_from_events(events):
    selected = set()
    for ev in events:
        if not ev.addon_id:
            continue
        if ev.event_type in EVENT_SELECT:
            selected.add(ev.addon_id)
        elif ev.event_type in EVENT_UNSELECT:
            selected.discard(ev.addon_id)
    return sorted(selected)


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


def collect_training_records(limit=100):
    sessions = list(
        BookingSession.objects
        .filter(status__in=END_SESSION_STATUSES)
        .order_by("-created_at")[:limit]
    )
    if len(sessions) < limit:
        confirmed = (
            BookingSession.objects
            .filter(events__event_type="booking_confirm")
            .exclude(status__in=END_SESSION_STATUSES)
            .order_by("-created_at")[: max(limit - len(sessions), 0)]
        )
        sessions.extend(list(confirmed))
    records = []
    room_type_cache = {}
    for session in sessions:
        events = list(
            AddonEvent.objects.filter(session_id=session.session_id).order_by("created_at")
        )
        if not events:
            continue
        addons_final = _final_addons_from_events(events)
        if not addons_final:
            continue
        last_event = events[-1]
        room_type_id = (
            session.room_type_id
            or last_event.room_type_id
            or (last_event.room_type_id if last_event else None)
        )
        room_type = None
        if room_type_id:
            room_type = room_type_cache.get(room_type_id)
            if room_type is None:
                room_type = RoomType.objects.filter(room_type_id=room_type_id).first()
                room_type_cache[room_type_id] = room_type
        num_adults = session.num_adults or last_event.num_adults or 1
        num_children = session.num_children or last_event.num_children or 0
        records.append({
            "session_id": str(session.session_id),
            "addons_final": addons_final,
            "room_type_id": int(room_type_id) if room_type_id else None,
            "guests_bucket": _guests_bucket(num_adults, num_children),
            "price_band": _price_band_from_room_type(room_type),
            "user_id": session.user_id,
        })
    return records


def build_addon_vocab(records, addon_dim=23):
    counter = Counter()
    for rec in records:
        counter.update(rec["addons_final"])
    most_common = [aid for aid, _ in counter.most_common(addon_dim)]
    return {addon_id: idx for idx, addon_id in enumerate(most_common)}


def build_room_type_vocab(records):
    ids = sorted({rec["room_type_id"] for rec in records if rec["room_type_id"]})
    return {room_type_id: idx for idx, room_type_id in enumerate(ids)}


def vectorize_records(records, addon_vocab, room_type_vocab):
    addon_dim = len(addon_vocab)
    room_dim = len(room_type_vocab)
    guest_dim = 4
    price_dim = 3
    x_addon = []
    x_context = []
    meta = []
    for rec in records:
        addon_vec = np.zeros(addon_dim, dtype=np.float32)
        for addon_id in rec["addons_final"]:
            idx = addon_vocab.get(addon_id)
            if idx is not None:
                addon_vec[idx] = 1.0
        guest_vec = np.zeros(guest_dim, dtype=np.float32)
        guest_vec[rec["guests_bucket"]] = 1.0
        room_vec = np.zeros(room_dim, dtype=np.float32)
        if rec["room_type_id"] in room_type_vocab:
            room_vec[room_type_vocab[rec["room_type_id"]]] = 1.0
        price_vec = np.zeros(price_dim, dtype=np.float32)
        if rec["price_band"] is not None:
            price_vec[int(rec["price_band"])] = 1.0
        ctx = np.concatenate([guest_vec, room_vec, price_vec], axis=0)
        x_addon.append(addon_vec)
        x_context.append(ctx)
        meta.append(rec)
    return np.array(x_addon), np.array(x_context), meta


def build_feature_meta(addon_vocab, room_type_vocab):
    return {
        "addon_vocab": addon_vocab,
        "room_type_vocab": room_type_vocab,
        "addon_dim": len(addon_vocab),
        "context_dim": 4 + len(room_type_vocab) + 3,
        "guest_buckets": 4,
        "price_bands": 3,
    }

