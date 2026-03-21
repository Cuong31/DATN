"use client";
import React from "react";
import { useRouter } from "next/navigation";
import { computeDisplayPrice, formatRoomPrice, sanitizeSurchargeLabel } from "../../../lib/utils/pricing";
import { useAuth } from "../../../lib/hooks/useAuth";
import { isAuthenticated } from "../../../lib/api/auth";

const RoomCard = ({
  room,
  showBookButton = false,
  showViewButton = true,
  cardClickable = true,
  onBook,
  onView,
  onSelect,
  selected = false,
  searchContext = null,
}) => {
  const router = useRouter();
  const { authenticated } = useAuth();

  // room_type_id for room type; or nested room_type (when passing physical rooms)
  const roomTypeId =
    room.room_type_id ||
    room?.room_type?.room_type_id ||
    room?.room_type?.id ||
    room.id;
  const roomInstanceId = room.room_id ?? null; // only set when physical room exists
  const displayPrice = room.price_with_delta || computeDisplayPrice(room);
  const delta = room.price_delta || (room.meta && room.meta.price_delta) || 0;
  const deltaLabel =
    room.feature ||
    (room.meta && room.meta.feature) ||
    room.view ||
    (room.meta && room.meta.view) ||
    "phụ thu thêm";
  const displayDeltaLabel = sanitizeSurchargeLabel(deltaLabel) || "phụ thu thêm";

  const handleBookNow = () => {
    const searchParams = new URLSearchParams({
      roomId: String(roomTypeId),
      name: room.name,
      price: String(displayPrice),
    });
    if (roomInstanceId) {
      searchParams.set("room", String(roomInstanceId));
    }
    if (searchContext?.checkIn) {
      searchParams.set("checkIn", searchContext.checkIn);
    }
    if (searchContext?.checkOut) {
      searchParams.set("checkOut", searchContext.checkOut);
    }
    if (searchContext?.guests) {
      searchParams.set("guests", String(searchContext.guests));
    }
    const bookingUrl = `/booking?${searchParams.toString()}`;
    const loggedIn = authenticated || isAuthenticated();
    if (!loggedIn) {
      router.push(`/login?redirect=${encodeURIComponent(bookingUrl)}`);
      return;
    }
    if (onBook) {
      onBook();
      return;
    }
    router.push(bookingUrl);
  };

  const handleViewRooms = () => {
    if (onView) {
      onView();
      return;
    }
    const roomParams = new URLSearchParams();
    if (searchContext?.checkIn) {
      roomParams.set("checkIn", searchContext.checkIn);
    }
    if (searchContext?.checkOut) {
      roomParams.set("checkOut", searchContext.checkOut);
    }
    if (searchContext?.guests) {
      roomParams.set("guests", String(searchContext.guests));
    }
    const roomListUrl = roomParams.toString()
      ? `/hotel/${roomTypeId}/rooms?${roomParams.toString()}`
      : `/hotel/${roomTypeId}/rooms`;
    router.push(roomListUrl);
  };

  return (
    <article
      className="room-card"
      onClick={
        cardClickable
          ? handleViewRooms
          : onSelect
          ? () => onSelect(room)
          : undefined
      }
      style={{
        cursor: cardClickable || onSelect ? "pointer" : "default",
        border: selected ? "2px solid #2563eb" : undefined,
        boxShadow: selected ? "0 8px 20px rgba(37,99,235,0.18)" : undefined,
      }}
    >
      <img
        src={room.main_image || room.image}
        alt={room.name}
        className="room-image"
        onError={(e) => {
          e.currentTarget.src = "/images/RoomsSection1.jpg";
        }}
      />
      <div className="room-body">
        <h3>{room.name}</h3>
        <p className="room-desc">{room.description}</p>
        <div className="room-meta">
          <span>👤 {room.max_adults || room.beds || 2}</span>
          <span>
            Từ {formatRoomPrice(displayPrice, room?.currency)}/đêm
          </span>
        </div>
        {delta ? (
          <div style={{ color: "#4b5563", fontSize: 13, marginTop: 4 }}>
            Phụ thu {displayDeltaLabel}: +{formatRoomPrice(delta, room?.currency)} (đã cộng vào giá hiển thị)
          </div>
        ) : null}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {showBookButton && (
            <button
              className="primary-btn small"
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (onSelect) onSelect(room);
                handleBookNow();
              }}
            >
          Đặt ngay
        </button>
          )}
          {showViewButton && (
            <button
              className="secondary-btn small"
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleViewRooms();
              }}
            >
              Xem phòng
            </button>
          )}
        </div>
      </div>
    </article>
  );
};

export default RoomCard;
