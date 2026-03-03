"use client";
import React from "react";
import { useRouter } from "next/navigation";
import { useRoom } from "../../../lib/hooks/useRooms";
import { getRoomById } from "../../../data/roomsData";
import { computeDisplayPrice, computeTotal, formatRoomPrice } from "../../../lib/utils/pricing";

const HotelBookingSummary = ({ roomId, room: propRoom }) => {
  const router = useRouter();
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
  const total = computeTotal({ pricePerNight, nights, fees: 1 });
  const currency = room?.currency || "USD";

  const handleContinue = () => {
    router.push("/stay-details");
  };

  return (
    <div className="booking-summary">
      {/* Room Summary */}
      <div className="booking-summary-room">
        <h4 className="booking-summary-room-title">
          (1x) {room.name} – Phòng kèm bữa sáng
        </h4>

        <div className="booking-summary-room-meta">
          <span>👤 {room.max_adults || room.guests || "2"}</span>
          <span className="booking-summary-divider">|</span>
          <span>{room.nights || 1} đêm</span>
        </div>

        <ul className="booking-summary-tags">
          <li>Đặt phòng này không hoàn tiền.</li>
          <li>Không thể đổi lịch.</li>
          <li>Wi-Fi miễn phí.</li>
        </ul>
      </div>

      {/* Price details */}
      <div className="booking-summary-prices">
        <h5 className="booking-summary-section-title">Chi tiết giá</h5>

        <div className="booking-summary-row">
          <span>Giá phòng</span>
          <span>{formatRoomPrice(pricePerNight, currency)}</span>
        </div>

        <div className="booking-summary-row booking-summary-row-sub">
          <span>
            (1x) {room.name} – {room.breakfast_included ? 'Phòng kèm bữa sáng' : 'Phòng'} ({nights} đêm)
          </span>
          <span>{formatRoomPrice(pricePerNight, currency)}</span>
        </div>

        <div className="booking-summary-row">
          <span>Thuế và phí</span>
          <span>{formatRoomPrice(1, currency)}</span>
        </div>

        <div className="booking-summary-row booking-summary-total">
          <span>Tổng cộng</span>
          <span>{formatRoomPrice(total, currency)}</span>
        </div>

        <div className="booking-summary-note">
          1 phòng, {room.nights || 1} đêm
        </div>
      </div>
    </div>
  );
};

export default HotelBookingSummary;
