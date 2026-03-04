"use client";
import React from "react";
import { useRoom } from "../../../lib/hooks/useRooms";
import { getRoomById } from "../../../data/roomsData";
import { computeDisplayPrice, convertToVnd, formatRoomPrice, formatVnd } from "../../../lib/utils/pricing";
import { translateAmenityLabel } from "../../../lib/utils/amenityI18n";

const HotelBookingSummary = ({ roomId, room: propRoom, amenitySurchargeVnd = 0 }) => {
  const { room: apiRoom } = useRoom(roomId);
  
  // Use prop room if provided, otherwise use API room, otherwise fallback
  const fallbackRoom = getRoomById(roomId || 1) || {
    name: "Phòng tiêu chuẩn",
    base_price: 10,
    guests: "2 người lớn",
    nights: 1,
  };
  const room = propRoom || apiRoom || fallbackRoom;
  const pricePerNight = computeDisplayPrice(room);
  const nights = room.nights || 1;
  const currency = room?.currency || "USD";
  const baseTotalVnd = (convertToVnd(pricePerNight, currency) || 0) * Number(nights || 1);
  const surchargeVnd = Number(amenitySurchargeVnd || 0);
  const totalVnd = baseTotalVnd + surchargeVnd;
  const guestLabel = room.max_adults
    ? `${room.max_adults} khách`
    : room.guests || "2 khách";
  const roomTypeLabel = room?.type || room?.room_type?.name || "Phòng";
  const amenitySource = Array.isArray(room?.amenities_list) && room.amenities_list.length > 0
    ? room.amenities_list.map((a) => a?.name).filter(Boolean)
    : [...(room?.amenitiesLeft || []), ...(room?.amenitiesRight || [])];
  const topAmenities = Array.from(new Set(amenitySource)).slice(0, 3);

  return (
    <div className="booking-summary">
      <div className="booking-summary-room">
        <h4 className="booking-summary-room-title">{room.name}</h4>
        <div className="booking-summary-room-meta">
          <span>{roomTypeLabel}</span>
          <span className="booking-summary-dot">•</span>
          <span>{guestLabel}</span>
          <span className="booking-summary-dot">•</span>
          <span>{nights} đêm</span>
        </div>
        {topAmenities.length > 0 && (
          <div className="booking-summary-amenities">
            {topAmenities.map((item) => (
              <span key={item} className="booking-summary-chip">
                {translateAmenityLabel(item)}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="booking-summary-prices">
        <h5 className="booking-summary-section-title">Chi tiết giá</h5>

        <div className="booking-summary-row">
          <span>Giá 1 đêm</span>
          <span>{formatRoomPrice(pricePerNight, currency)}</span>
        </div>

        <div className="booking-summary-row booking-summary-row-sub">
          <span>1 phòng x {nights} đêm</span>
          <span>{formatRoomPrice(pricePerNight * nights, currency)}</span>
        </div>

        {surchargeVnd > 0 && (
          <div className="booking-summary-row booking-summary-row-sub">
            <span>Tiện ích thêm</span>
            <span>+{formatVnd(surchargeVnd)}</span>
          </div>
        )}

        <div className="booking-summary-row">
          <span>Thuế và phí</span>
          <span>Đã bao gồm</span>
        </div>

        <div className="booking-summary-row booking-summary-total">
          <span>Tổng cộng</span>
          <span>{formatVnd(totalVnd)}</span>
        </div>

        <div className="booking-summary-note">
          Giá cho 1 phòng, {nights} đêm
        </div>
      </div>
    </div>
  );
};

export default HotelBookingSummary;
