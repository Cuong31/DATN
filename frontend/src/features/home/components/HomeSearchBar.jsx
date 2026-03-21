"use client";

import React, { useState } from "react";

const HomeSearchBar = ({ defaultValues, onSearch }) => {
  const [formState, setFormState] = useState({
    destination: defaultValues?.destination || "Hotel ROMANIA",
    checkIn: defaultValues?.checkIn || "",
    checkOut: defaultValues?.checkOut || "",
    guests: Number(defaultValues?.guests || 2),
  });
  const [error, setError] = useState("");

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormState((prev) => ({
      ...prev,
      [name]: name === "guests" ? Number(value || 1) : value,
    }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setError("");

    if (formState.checkIn && formState.checkOut) {
      const checkIn = new Date(formState.checkIn);
      const checkOut = new Date(formState.checkOut);
      if (Number.isNaN(checkIn.getTime()) || Number.isNaN(checkOut.getTime()) || checkOut <= checkIn) {
        setError("Ngày trả phòng cần sau ngày nhận phòng.");
        return;
      }
    }

    onSearch?.(formState);
  };

  return (
    <div
      style={{
        maxWidth: 1120,
        margin: "0 auto",
        background: "#fff",
        border: "1px solid #e5e7eb",
        borderRadius: 18,
        boxShadow: "0 18px 45px rgba(15, 23, 42, 0.08)",
        padding: 16,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
        <div>
          <div style={{ fontSize: 12, fontWeight: 700, color: "#2563eb", textTransform: "uppercase" }}>
            Tìm kiếm nhanh
          </div>
          <div style={{ fontSize: 20, fontWeight: 700, color: "#111827", marginTop: 4 }}>
            Chọn ngày ở và số khách để tìm phòng phù hợp
          </div>
        </div>
        <div style={{ fontSize: 13, color: "#6b7280", alignSelf: "center" }}>
          Tìm kiếm trong khách sạn hiện tại, không chuyển sang trang khác.
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(180px, 1.4fr) repeat(2, minmax(150px, 1fr)) minmax(120px, 0.8fr) auto",
          gap: 12,
          marginTop: 16,
          alignItems: "end",
        }}
      >
        <label style={{ display: "grid", gap: 6 }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: "#374151" }}>Khách sạn</span>
          <input
            name="destination"
            value={formState.destination}
            readOnly
            style={{
              height: 46,
              borderRadius: 12,
              border: "1px solid #d1d5db",
              padding: "0 14px",
              fontSize: 14,
              background: "#f9fafb",
              color: "#111827",
            }}
          />
        </label>

        <label style={{ display: "grid", gap: 6 }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: "#374151" }}>Nhận phòng</span>
          <input
            type="date"
            name="checkIn"
            value={formState.checkIn}
            onChange={handleChange}
            style={{
              height: 46,
              borderRadius: 12,
              border: "1px solid #d1d5db",
              padding: "0 14px",
              fontSize: 14,
              color: "#111827",
            }}
          />
        </label>

        <label style={{ display: "grid", gap: 6 }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: "#374151" }}>Trả phòng</span>
          <input
            type="date"
            name="checkOut"
            value={formState.checkOut}
            onChange={handleChange}
            style={{
              height: 46,
              borderRadius: 12,
              border: "1px solid #d1d5db",
              padding: "0 14px",
              fontSize: 14,
              color: "#111827",
            }}
          />
        </label>

        <label style={{ display: "grid", gap: 6 }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: "#374151" }}>Số khách</span>
          <input
            type="number"
            name="guests"
            min="1"
            max="10"
            value={formState.guests}
            onChange={handleChange}
            style={{
              height: 46,
              borderRadius: 12,
              border: "1px solid #d1d5db",
              padding: "0 14px",
              fontSize: 14,
              color: "#111827",
            }}
          />
        </label>

        <button
          type="submit"
          className="primary-btn"
          style={{ height: 46, borderRadius: 12, padding: "0 18px", whiteSpace: "nowrap" }}
        >
          Tìm phòng phù hợp
        </button>
      </form>

      {error ? (
        <div style={{ marginTop: 10, color: "#dc2626", fontSize: 13 }}>
          {error}
        </div>
      ) : null}
    </div>
  );
};

export default HomeSearchBar;
