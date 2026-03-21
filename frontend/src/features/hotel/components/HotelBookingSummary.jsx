"use client";
import React, { useMemo } from "react";
import { useRoom } from "../../../lib/hooks/useRooms";
import { getRoomById } from "../../../data/roomsData";
import { computeDisplayPrice, convertToVnd, formatRoomPrice, formatVnd } from "../../../lib/utils/pricing";
import { translateAmenityLabel } from "../../../lib/utils/amenityI18n";

const HotelBookingSummary = ({
  roomId,
  room: propRoom,
  formState = null,
  selectedAddonDetails = [],
  amenitySurchargeVnd = 0,
}) => {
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
  const nights = useMemo(() => {
    const checkIn = formState?.check_in;
    const checkOut = formState?.check_out;
    if (checkIn && checkOut) {
      const start = new Date(checkIn);
      const end = new Date(checkOut);
      const diff = (end - start) / (1000 * 60 * 60 * 24);
      if (!Number.isNaN(diff) && diff > 0) {
        return diff;
      }
    }
    return room.nights || 1;
  }, [formState?.check_in, formState?.check_out, room.nights]);
  const currency = room?.currency || "USD";
  const baseTotalVnd = (convertToVnd(pricePerNight, currency) || 0) * Number(nights || 1);
  const surchargeVnd = Number(amenitySurchargeVnd || 0);
  const addonTotalVnd = selectedAddonDetails.reduce((sum, item) => {
    const addonPrice = convertToVnd(item.price || 0, item.currency || "VND") || 0;
    return sum + addonPrice * Number(item.qty || 1);
  }, 0);
  const totalVnd = baseTotalVnd + surchargeVnd + addonTotalVnd;
  const guestLabel = formState?.guests
    ? `${formState.guests} khách`
    : room.max_adults
    ? `${room.max_adults} khách`
    : room.guests || "2 khách";
  const roomTypeLabel = room?.type || room?.room_type?.name || "Phòng";
  const roomImage = room?.main_image || room?.image || "/images/RoomsSection1.jpg";
  const amenitySource = Array.isArray(room?.amenities_list) && room.amenities_list.length > 0
    ? room.amenities_list.map((a) => a?.name).filter(Boolean)
    : [...(room?.amenitiesLeft || []), ...(room?.amenitiesRight || [])];
  const topAmenities = Array.from(new Set(amenitySource)).slice(0, 3);
  const selectedAmenities = Array.isArray(formState?.amenities) ? formState.amenities : [];
  const checkInDisplay = formState?.check_in || "--";
  const checkOutDisplay = formState?.check_out || "--";

  return (
    <div className="booking-summary">
      <div className="booking-summary-room">
        <img
          src={roomImage}
          alt={room?.name || "Phòng đã chọn"}
          style={{
            width: "100%",
            height: 180,
            objectFit: "cover",
            borderRadius: 10,
            marginBottom: 14,
          }}
          onError={(e) => {
            e.currentTarget.src = "/images/RoomsSection1.jpg";
          }}
        />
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
          <span>Nhận / trả phòng</span>
          <span>{checkInDisplay} → {checkOutDisplay}</span>
        </div>

        <div className="booking-summary-row booking-summary-row-sub">
          <span>Số đêm / số khách</span>
          <span>{nights} đêm • {guestLabel}</span>
        </div>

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
            <span>Tiện ích thêm đã chọn</span>
            <span>+{formatVnd(surchargeVnd)}</span>
          </div>
        )}

        {selectedAmenities.length > 0 && (
          <div style={{ marginTop: 12 }}>
            <div className="booking-summary-section-title" style={{ marginBottom: 8 }}>
              Tiện ích đã chọn
            </div>
            <div className="booking-summary-amenities">
              {selectedAmenities.map((item) => (
                <span key={item} className="booking-summary-chip">
                  {translateAmenityLabel(item)}
                </span>
              ))}
            </div>
          </div>
        )}

        {selectedAddonDetails.length > 0 && (
          <div style={{ marginTop: 14 }}>
            <div className="booking-summary-section-title" style={{ marginBottom: 8 }}>
              Dịch vụ bổ sung
            </div>
            <div style={{ display: "grid", gap: 8 }}>
              {selectedAddonDetails.map((item) => (
                <div key={item.addon_id} className="booking-summary-row booking-summary-row-sub">
                  <span>{item.name} x{item.qty || 1}</span>
                  <span>+{formatRoomPrice((item.price || 0) * (item.qty || 1), item.currency || "VND")}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {addonTotalVnd > 0 && (
          <div className="booking-summary-row booking-summary-row-sub" style={{ marginTop: 12 }}>
            <span>Tổng dịch vụ bổ sung</span>
            <span>+{formatVnd(addonTotalVnd)}</span>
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
