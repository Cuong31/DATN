"use client";
import React from "react";
import { translateAmenityLabel } from "../../../lib/utils/amenityI18n";
import { formatVnd } from "../../../lib/utils/pricing";

const AmenitiesSelector = ({
  amenities = [],
  selected = [],
  onChange,
  loading = false,
  amenityPriceMap = {},
}) => {
  const toggle = (item) => {
    const exists = selected.includes(item);
    const next = exists
      ? selected.filter((i) => i !== item)
      : [...selected, item];
    onChange(next);
  };

  if (loading) {
    return (
      <div style={{ color: "#6b7280", fontSize: 13 }}>
        Đang tải danh sách tiện ích...
      </div>
    );
  }

  if (!amenities || amenities.length === 0) {
    return (
      <div style={{ color: "#6b7280", fontSize: 13 }}>
        Hiện chưa có danh sách tiện ích khả dụng.
      </div>
    );
  }

  const [expanded, setExpanded] = React.useState(false);
  const visibleList = expanded ? amenities : amenities.slice(0, 3);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <h4 style={{ margin: 0 }}>Chọn tiện ích mong muốn</h4>
        <span style={{ color: "#6b7280", fontSize: 13 }}>
          (giúp khách sạn chuẩn bị tốt hơn)
        </span>
      </div>
      <div style={{ display: "grid", gap: 6 }}>
        {visibleList.map((a) => (
          <label
            key={a}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "8px 10px",
              border: "1px solid #e5e7eb",
              borderRadius: 8,
            }}
          >
            <input
              type="checkbox"
              checked={selected.includes(a)}
              onChange={() => toggle(a)}
            />
            <span style={{ fontSize: 14, flex: 1 }}>{translateAmenityLabel(a)}</span>
            <span style={{ fontSize: 13, fontWeight: 600, color: "#2563eb" }}>
              +{formatVnd(amenityPriceMap[a] || 0)}
            </span>
          </label>
        ))}
      </div>
      {amenities.length > 3 && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          style={{
            alignSelf: "flex-start",
            padding: "6px 10px",
            borderRadius: 8,
            border: "1px solid #e5e7eb",
            background: "#fff",
            cursor: "pointer",
            fontSize: 13,
          }}
        >
          {expanded ? "Thu gọn" : "Xem thêm"}
        </button>
      )}
      {selected.length > 0 && (
        <div style={{ color: "#2563eb", fontSize: 13 }}>
          Đã chọn: {selected.map((item) => translateAmenityLabel(item)).join(", ")}
        </div>
      )}
    </div>
  );
};

export default AmenitiesSelector;

