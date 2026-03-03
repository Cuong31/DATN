"use client";
import React, { useMemo } from "react";
import { computeDisplayPrice, computeTotal, formatRoomPrice } from "../../../lib/utils/pricing";

const BookingSummarySticky = ({ room, checkIn, checkOut, guests }) => {
  const nights = useMemo(() => {
    if (!checkIn || !checkOut) return 1;
    const start = new Date(checkIn);
    const end = new Date(checkOut);
    const diff = (end - start) / (1000 * 60 * 60 * 24);
    return diff > 0 ? diff : 1;
  }, [checkIn, checkOut]);

  const pricePerNight = computeDisplayPrice(room);
  const total = computeTotal({ pricePerNight, nights, fees: 0 });
  const currency = room?.currency || "USD";

  return (
    <aside
      style={{
        position: "sticky",
        top: 80,
        alignSelf: "start",
        padding: 16,
        border: "1px solid #e5e7eb",
        borderRadius: 12,
        background: "#fff",
        boxShadow: "0 10px 30px rgba(0,0,0,0.05)",
        minWidth: 280,
      }}
    >
      <h4 style={{ marginBottom: 8, fontSize: 16, fontWeight: 700 }}>
        Tóm tắt giá
      </h4>
      <div style={{ fontWeight: 600 }}>{room?.name || "Phòng"}</div>
      <div style={{ color: "#4b5563", marginTop: 4 }}>
        👤 {guests || room?.max_adults || 2} khách
      </div>
      <div style={{ color: "#4b5563", marginTop: 4 }}>
        {checkIn || "--"} → {checkOut || "--"} ({nights} đêm)
      </div>
      <div
        style={{
          marginTop: 12,
          display: "flex",
          justifyContent: "space-between",
          fontWeight: 600,
        }}
      >
        <span>Giá/đêm</span>
        <span>{formatRoomPrice(pricePerNight, currency)}</span>
      </div>
      <div
        style={{
          marginTop: 8,
          display: "flex",
          justifyContent: "space-between",
        }}
      >
        <span>Số đêm</span>
        <span>{nights}</span>
      </div>
      <div
        style={{
          marginTop: 12,
          borderTop: "1px solid #e5e7eb",
          paddingTop: 12,
          display: "flex",
          justifyContent: "space-between",
          fontWeight: 700,
        }}
      >
        <span>Tổng</span>
        <span>{formatRoomPrice(total, currency)}</span>
      </div>
    </aside>
  );
};

export default BookingSummarySticky;

