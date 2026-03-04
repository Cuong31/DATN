"use client";
import React, { useMemo } from "react";
import { computeDisplayPrice, computeTotal, convertToVnd, formatRoomPrice, formatVnd } from "../../../lib/utils/pricing";

const BookingSummarySticky = ({
  room,
  checkIn,
  checkOut,
  guests,
  totalPrice = null,
  currency: currencyOverride = null,
  amenitySurchargeVnd = 0,
}) => {
  const nights = useMemo(() => {
    if (!checkIn || !checkOut) return 1;
    const start = new Date(checkIn);
    const end = new Date(checkOut);
    const diff = (end - start) / (1000 * 60 * 60 * 24);
    return diff > 0 ? diff : 1;
  }, [checkIn, checkOut]);

  const pricePerNight = computeDisplayPrice(room);
  const total = computeTotal({ pricePerNight, nights, fees: 0 });
  const currency = currencyOverride || room?.currency || "USD";
  const fallbackTotalVnd = (convertToVnd(total || 0, currency) || 0) + Number(amenitySurchargeVnd || 0);
  const displayTotal = totalPrice != null ? formatRoomPrice(totalPrice, currency) : formatVnd(fallbackTotalVnd);

  return (
    <aside className="stay-summary-sticky">
      <h4 className="stay-summary-title">Tóm tắt giá</h4>
      <div className="stay-summary-room">{room?.name || "Phòng"}</div>
      <div className="stay-summary-meta">
        👤 {guests || room?.max_adults || 2} khách
      </div>
      <div className="stay-summary-meta">
        {checkIn || "--"} → {checkOut || "--"} ({nights} đêm)
      </div>
      <div className="stay-summary-row stay-summary-row-strong">
        <span>Giá/đêm</span>
        <span>{formatRoomPrice(pricePerNight, currency)}</span>
      </div>
      <div className="stay-summary-row">
        <span>Số đêm</span>
        <span>{nights}</span>
      </div>
      {Number(amenitySurchargeVnd || 0) > 0 && (
        <div className="stay-summary-row">
          <span>Tiện ích thêm</span>
          <span>+{formatVnd(amenitySurchargeVnd)}</span>
        </div>
      )}
      <div className="stay-summary-row stay-summary-total">
        <span>Tổng</span>
        <span>{displayTotal}</span>
      </div>
    </aside>
  );
};

export default BookingSummarySticky;

