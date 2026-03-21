"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import Navbar from "../../../shared/components/layout/Navbar";
import Footer from "../../../shared/components/layout/Footer";
import {
  getRooms,
  createRoom,
  updateRoom,
  deleteRoom,
} from "../../../lib/api/rooms"; // room types
import apiClient from "../../../lib/api/client";
import {
  listRoomItems,
  createRoomItem,
  updateRoomItem,
  deleteRoomItem,
  getRoomStats,
} from "../../../lib/api/roomItems"; // physical rooms
import { getAmenityStats } from "../../../lib/api/amenities";
import { listAddons } from "../../../lib/api/addons";
import { getBookingCustomerStats } from "../../../lib/api/bookings";
import { listUsers, updateUserProfile, createUserProfile } from "../../../lib/api/users";
import { deleteUserProfile } from "../../../lib/api/users";
import { useAmenities } from "../../../lib/hooks/useAmenities";
import { formatRoomPrice } from "../../../lib/utils/pricing";
import { translateAmenityLabel } from "../../../lib/utils/amenityI18n";
import {
  ResponsiveContainer,
  LineChart as RechartsLineChart,
  BarChart as RechartsBarChart,
  ComposedChart as RechartsComposedChart,
  PieChart as RechartsPieChart,
  Pie as RechartsPie,
  Cell as RechartsCell,
  Line as RechartsLine,
  Bar as RechartsBar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";

const emptyRoom = {
  name: "",
  slug: "",
  area: "",
  type: "Room",
  stars: 4,
  description: "",
  base_price: "",
  currency: "USD",
  max_adults: 2,
  max_children: 0,
  breakfast_included: false,
};

const VIEW_MODES = ["Chỉnh sửa", "Thống kê"];
const EDIT_TABS = [
  "Phòng & Giá",
  "Dịch vụ",
  "Hệ thống & Users",
];
const STATS_TABS = [
  "Doanh thu theo thời gian",
  "Số lượng đặt phòng",
  "Tỷ lệ dùng dịch vụ bổ sung",
];

const ADMIN_MODULE_MAP = [
  {
    name: "Executive Dashboard",
    status: "done",
    currentTab: "Tổng quan",
    api: "bookings, roomItems, roomStats, chartStats",
    nextAction: "Bo sung canh bao overbooking/no-show theo nguong.",
  },
  {
    name: "Reservations & Front Desk",
    status: "done",
    currentTab: "Đặt phòng",
    api: "getBookings, updateBooking",
    nextAction: "Them check-in/check-out 1 cham + booking calendar.",
  },
  {
    name: "Rooms, Inventory & Pricing",
    status: "done",
    currentTab: "Phòng & Giá",
    api: "rooms, roomItems, seasonal-pricing",
    nextAction: "Them stop-sell, min/max stay theo ngay.",
  },
  {
    name: "Service Analytics",
    status: "done",
    currentTab: "Dịch vụ",
    api: "getAmenityStats",
    nextAction: "Them doanh thu theo tung dich vu bo sung.",
  },
  {
    name: "Revenue Intelligence",
    status: "done",
    currentTab: "Báo cáo + Thống kê",
    api: "chart-stats, roomStats, booking-customer-stats",
    nextAction: "Them du bao 7/30/90 ngay va pickup trend.",
  },
  {
    name: "CRM & Loyalty",
    status: "in_progress",
    currentTab: "CRM",
    api: "booking-customer-stats",
    nextAction: "Them profile 360, segmentation VIP, loyalty points.",
  },
  {
    name: "Security, RBAC, Audit",
    status: "in_progress",
    currentTab: "Hệ thống & Users",
    api: "users API + role update",
    nextAction: "Them permission matrix + audit log chi tiet.",
  },
];

const STATUS_META = {
  done: { label: "Da co", bg: "#dcfce7", color: "#166534" },
  in_progress: { label: "Dang trien khai", bg: "#fef3c7", color: "#92400e" },
  planned: { label: "Ke hoach", bg: "#e0e7ff", color: "#3730a3" },
};

const chartColors = [
  "#2563eb",
  "#16a34a",
  "#f97316",
  "#ef4444",
  "#7c3aed",
  "#14b8a6",
  "#eab308",
];

const ChartCard = ({ title, subtitle, children }) => (
  <div
    style={{
      border: "1px solid #e5e7eb",
      borderRadius: 12,
      padding: 14,
      background: "#fff",
      boxShadow: "0 10px 30px rgba(0,0,0,0.04)",
      minHeight: 180,
      display: "grid",
      gap: 10,
    }}
  >
    <div>
      <div style={{ fontWeight: 700 }}>{title}</div>
      {subtitle && <div style={{ fontSize: 12, color: "#6b7280" }}>{subtitle}</div>}
    </div>
    {children}
  </div>
);

const MetricCard = ({ label, value, hint, tone = "neutral" }) => {
  const toneMap = {
    neutral: { bg: "#f8fafc", border: "#e5e7eb", value: "#111827" },
    success: { bg: "#ecfdf3", border: "#bbf7d0", value: "#166534" },
    warning: { bg: "#fffbeb", border: "#fde68a", value: "#92400e" },
    info: { bg: "#eff6ff", border: "#bfdbfe", value: "#1d4ed8" },
  };
  const currentTone = toneMap[tone] || toneMap.neutral;
  return (
    <div
      style={{
        border: `1px solid ${currentTone.border}`,
        borderRadius: 10,
        padding: 12,
        background: currentTone.bg,
        display: "grid",
        gap: 4,
      }}
    >
      <div style={{ fontSize: 12, color: "#6b7280" }}>{label}</div>
      <div style={{ fontSize: 20, fontWeight: 700, color: currentTone.value }}>{value}</div>
      {hint ? <div style={{ fontSize: 12, color: "#4b5563" }}>{hint}</div> : null}
    </div>
  );
};

const RoomPriceToolbar = ({ onAddRoomType, onAddRoom }) => (
  <div
    style={{
      border: "1px solid #e5e7eb",
      borderRadius: 12,
      padding: 12,
      background: "#fff",
      boxShadow: "0 10px 30px rgba(0,0,0,0.04)",
      display: "flex",
      gap: 8,
      flexWrap: "wrap",
      alignItems: "center",
      marginBottom: 12,
    }}
  >
    <button
      type="button"
      onClick={onAddRoomType}
      style={{
        padding: "9px 12px",
        borderRadius: 8,
        border: "1px solid #2563eb",
        background: "#eff6ff",
        color: "#1d4ed8",
        cursor: "pointer",
        fontWeight: 600,
      }}
    >
      Thêm loại phòng
    </button>
    <button
      type="button"
      onClick={onAddRoom}
      style={{
        padding: "9px 12px",
        borderRadius: 8,
        border: "1px solid #16a34a",
        background: "#ecfdf3",
        color: "#166534",
        cursor: "pointer",
        fontWeight: 600,
      }}
    >
      Thêm phòng
    </button>
  </div>
);

const RoomTypeList = ({
  roomTypes,
  selectedRoomTypeId,
  onSelectRoomType,
}) => (
  <section
    style={{
      border: "1px solid #e5e7eb",
      borderRadius: 12,
      padding: 12,
      background: "#fff",
      boxShadow: "0 10px 30px rgba(0,0,0,0.04)",
      minHeight: 320,
    }}
  >
    <h3 style={{ margin: "0 0 10px 0" }}>Danh sách loại phòng</h3>
    <div style={{ display: "grid", gap: 8 }}>
      {roomTypes.map((type) => {
        const active = String(selectedRoomTypeId || "") === String(type.id || "");
        return (
          <button
            key={type.id}
            type="button"
            onClick={() => onSelectRoomType(type.id)}
            style={{
              textAlign: "left",
              border: active ? "1px solid #2563eb" : "1px solid #e5e7eb",
              background: active ? "#eff6ff" : "#fff",
              borderRadius: 10,
              padding: 10,
              cursor: "pointer",
              display: "grid",
              gap: 4,
            }}
          >
            <div style={{ fontWeight: 700, color: "#111827" }}>{type.name}</div>
            <div style={{ fontSize: 13, color: "#4b5563" }}>
              Giá cơ bản: {formatRoomPrice(type.price || 0, "VND")}
            </div>
            <div style={{ fontSize: 13, color: "#4b5563" }}>
              Số lượng phòng: <strong>{type.totalRooms || 0}</strong>
            </div>
          </button>
        );
      })}
      {roomTypes.length === 0 ? (
        <p style={{ margin: 0, color: "#6b7280" }}>Không có loại phòng phù hợp.</p>
      ) : null}
    </div>
  </section>
);

const RoomList = ({ rooms, onEditRoom, onDeleteRoom }) => {
  const getStatusMeta = (status) => {
    const normalized = String(status || "").toLowerCase();
    if (normalized === "available") return { label: "Trống", bg: "#ecfdf3", color: "#166534" };
    if (normalized === "occupied" || normalized === "checked_in") {
      return { label: "Đang ở", bg: "#fee2e2", color: "#991b1b" };
    }
    if (normalized === "maintenance") return { label: "Bảo trì", bg: "#fffbeb", color: "#92400e" };
    return { label: status || "--", bg: "#f3f4f6", color: "#374151" };
  };

  return (
    <section
      style={{
        border: "1px solid #e5e7eb",
        borderRadius: 12,
        padding: 12,
        background: "#fff",
        boxShadow: "0 10px 30px rgba(0,0,0,0.04)",
        minHeight: 320,
      }}
    >
      <h3 style={{ margin: "0 0 10px 0" }}>Danh sách phòng</h3>
      <div style={{ display: "grid", gap: 8 }}>
        {rooms.map((room) => {
          const meta = getStatusMeta(room.status);
          return (
            <div
              key={room.id}
              style={{
                border: "1px solid #e5e7eb",
                borderRadius: 10,
                padding: 10,
                display: "grid",
                gridTemplateColumns: "1fr auto",
                gap: 8,
              }}
            >
              <div>
                <div style={{ fontWeight: 700 }}>{room.code || "--"}</div>
                <div style={{ fontSize: 13, color: "#4b5563" }}>Loại: {room.typeName || "--"}</div>
                <div style={{ fontSize: 13, color: "#4b5563" }}>
                  Giá: {room.price ? formatRoomPrice(room.price, "VND") : "--"}
                </div>
              </div>
              <div style={{ display: "grid", gap: 6, justifyItems: "end" }}>
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    background: meta.bg,
                    color: meta.color,
                    borderRadius: 999,
                    padding: "4px 8px",
                  }}
                >
                  {meta.label}
                </span>
                <div style={{ display: "flex", gap: 6 }}>
                  <button
                    type="button"
                    onClick={() => onEditRoom(room.raw)}
                    style={{
                      padding: "6px 10px",
                      borderRadius: 8,
                      border: "1px solid #e5e7eb",
                      background: "#fff",
                      cursor: "pointer",
                    }}
                  >
                    Sửa
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteRoom(room.id)}
                    style={{
                      padding: "6px 10px",
                      borderRadius: 8,
                      border: "1px solid #ef4444",
                      background: "#fff1f2",
                      color: "#b91c1c",
                      cursor: "pointer",
                    }}
                  >
                    Xóa
                  </button>
                </div>
              </div>
            </div>
          );
        })}
        {rooms.length === 0 ? (
          <p style={{ margin: 0, color: "#6b7280" }}>Không có phòng phù hợp.</p>
        ) : null}
      </div>
    </section>
  );
};

const MonthRangeSelect = ({ startValue, endValue, onChange }) => {
  const now = new Date();
  const currentYear = now.getFullYear();
  const formatMonth = (date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    return `${y}-${m}`;
  };
  const setQuarter = (q, year = currentYear) => {
    const startMonth = (q - 1) * 3 + 1;
    const endMonth = startMonth + 2;
    onChange({
      start: `${year}-${String(startMonth).padStart(2, "0")}`,
      end: `${year}-${String(endMonth).padStart(2, "0")}`,
    });
  };
  const setLastMonths = (count) => {
    const end = new Date(now.getFullYear(), now.getMonth(), 1);
    const start = new Date(end);
    start.setMonth(start.getMonth() - (count - 1));
    onChange({ start: formatMonth(start), end: formatMonth(end) });
  };
  const setYearToDate = () => {
    onChange({ start: `${currentYear}-01`, end: formatMonth(now) });
  };

  return (
    <div style={{ display: "grid", gap: 8 }}>
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <span style={{ fontSize: 12, color: "#6b7280" }}>Mốc thời gian</span>
        <input
          type="month"
          value={startValue}
          onChange={(e) => onChange({ start: e.target.value, end: endValue })}
          style={{ padding: "6px 8px", borderRadius: 8, border: "1px solid #e5e7eb" }}
        />
        <span style={{ fontSize: 12, color: "#6b7280" }}>→</span>
        <input
          type="month"
          value={endValue}
          onChange={(e) => onChange({ start: startValue, end: e.target.value })}
          style={{ padding: "6px 8px", borderRadius: 8, border: "1px solid #e5e7eb" }}
        />
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button
          type="button"
          onClick={() => setLastMonths(3)}
          style={{
            padding: "6px 10px",
            borderRadius: 8,
            border: "1px solid #e5e7eb",
            background: "#fff",
            cursor: "pointer",
          }}
        >
          3 tháng gần nhất
        </button>
        <button
          type="button"
          onClick={() => setLastMonths(6)}
          style={{
            padding: "6px 10px",
            borderRadius: 8,
            border: "1px solid #e5e7eb",
            background: "#fff",
            cursor: "pointer",
          }}
        >
          6 tháng gần nhất
        </button>
        <button
          type="button"
          onClick={setYearToDate}
          style={{
            padding: "6px 10px",
            borderRadius: 8,
            border: "1px solid #e5e7eb",
            background: "#fff",
            cursor: "pointer",
          }}
        >
          Năm nay
        </button>
        <button
          type="button"
          onClick={() => setQuarter(1)}
          style={{
            padding: "6px 10px",
            borderRadius: 8,
            border: "1px solid #e5e7eb",
            background: "#fff",
            cursor: "pointer",
          }}
        >
          Q1
        </button>
        <button
          type="button"
          onClick={() => setQuarter(2)}
          style={{
            padding: "6px 10px",
            borderRadius: 8,
            border: "1px solid #e5e7eb",
            background: "#fff",
            cursor: "pointer",
          }}
        >
          Q2
        </button>
        <button
          type="button"
          onClick={() => setQuarter(3)}
          style={{
            padding: "6px 10px",
            borderRadius: 8,
            border: "1px solid #e5e7eb",
            background: "#fff",
            cursor: "pointer",
          }}
        >
          Q3
        </button>
        <button
          type="button"
          onClick={() => setQuarter(4)}
          style={{
            padding: "6px 10px",
            borderRadius: 8,
            border: "1px solid #e5e7eb",
            background: "#fff",
            cursor: "pointer",
          }}
        >
          Q4
        </button>
      </div>
    </div>
  );
};

const DonutChart = ({ data, size = 120, thickness = 18, legendLimit }) => {
  const total = data.reduce((sum, d) => sum + (Number(d.value) || 0), 0);
  const legendData =
    Number.isInteger(legendLimit) && legendLimit > 0 ? data.slice(0, legendLimit) : data;
  const radius = size / 2 - thickness / 2;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  if (!total) {
    return <p style={{ margin: 0, color: "#6b7280" }}>Chưa có dữ liệu</p>;
  }

  return (
    <div style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: 12 }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
          {data.map((d, idx) => {
            const value = Number(d.value) || 0;
            const dash = (value / total) * circumference;
            const segment = (
              <circle
                key={`${d.label}-${idx}`}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={d.color || chartColors[idx % chartColors.length]}
                strokeWidth={thickness}
                strokeDasharray={`${dash} ${circumference - dash}`}
                strokeDashoffset={-offset}
                strokeLinecap="butt"
              />
            );
            offset += dash;
            return segment;
          })}
        </g>
      </svg>
      <div style={{ display: "grid", gap: 6 }}>
        {legendData.map((d, idx) => (
          <div key={`${d.label}-legend-${idx}`} style={{ display: "flex", gap: 8, fontSize: 13 }}>
            <span
              style={{
                width: 10,
                height: 10,
                borderRadius: 999,
                background: d.color || chartColors[idx % chartColors.length],
                marginTop: 4,
              }}
            />
            <span style={{ flex: 1 }}>{d.label}</span>
            <strong>{d.value}</strong>
          </div>
        ))}
        {data.length > legendData.length && (
          <div style={{ fontSize: 12, color: "#6b7280" }}>+{data.length - legendData.length} mục khác</div>
        )}
      </div>
    </div>
  );
};

const StackedBar = ({ data }) => {
  const total = data.reduce((sum, d) => sum + (Number(d.value) || 0), 0) || 1;
  return (
    <div>
      <div
        style={{
          display: "flex",
          height: 12,
          borderRadius: 999,
          overflow: "hidden",
          border: "1px solid #e5e7eb",
          background: "#f3f4f6",
        }}
      >
        {data.map((d, idx) => (
          <div
            key={`${d.label}-${idx}`}
            style={{
              width: `${((Number(d.value) || 0) / total) * 100}%`,
              background: d.color || chartColors[idx % chartColors.length],
            }}
          />
        ))}
      </div>
      <div style={{ display: "grid", gap: 6, marginTop: 10 }}>
        {data.map((d, idx) => (
          <div key={`${d.label}-legend-${idx}`} style={{ display: "flex", gap: 8, fontSize: 13 }}>
            <span
              style={{
                width: 10,
                height: 10,
                borderRadius: 999,
                background: d.color || chartColors[idx % chartColors.length],
                marginTop: 4,
              }}
            />
            <span style={{ flex: 1 }}>{d.label}</span>
            <strong>{d.value}</strong>
          </div>
        ))}
      </div>
    </div>
  );
};

const HorizontalBarChart = ({ data }) => {
  const max = Math.max(...data.map((d) => Number(d.value) || 0), 1);
  return (
    <div style={{ display: "grid", gap: 8 }}>
      {data.map((d, idx) => {
        const value = Number(d.value) || 0;
        const width = (value / max) * 100;
        return (
          <div key={`${d.label}-${idx}`} style={{ display: "grid", gap: 4 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}>
              <span style={{ color: "#4b5563" }}>{d.label}</span>
              <strong>{value}</strong>
            </div>
            <div
              style={{
                height: 10,
                borderRadius: 999,
                background: "#f3f4f6",
                overflow: "hidden",
                border: "1px solid #e5e7eb",
              }}
            >
              <div
                style={{
                  width: `${width}%`,
                  height: "100%",
                  background: d.color || chartColors[idx % chartColors.length],
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};

const BarChart = ({
  data,
  height = 140,
  showScale = false,
  scaleTicks = 5,
  valueFormatter = (v) => String(v),
  minWidthPx = 0,
  legendLimit,
}) => {
  const max = Math.max(...data.map((d) => Number(d.value) || 0), 1);
  const plotLeft = showScale ? 14 : 2;
  const plotRight = 98;
  const plotWidth = Math.max(plotRight - plotLeft, 1);
  const barWidth = data.length > 0 ? plotWidth / data.length : plotWidth;
  const barGap = Math.min(2.5, barWidth * 0.2);
  const tickCount = Math.max(Number(scaleTicks) || 5, 2);
  const niceStep = (value) => {
    if (!value || value <= 0) return 1;
    const exponent = Math.floor(Math.log10(value));
    const fraction = value / 10 ** exponent;
    let niceFraction = 1;
    if (fraction <= 1) niceFraction = 1;
    else if (fraction <= 2) niceFraction = 2;
    else if (fraction <= 5) niceFraction = 5;
    else niceFraction = 10;
    return niceFraction * 10 ** exponent;
  };
  const roundedStep = niceStep(max / (tickCount - 1));
  const roundedMax = Math.max(roundedStep * (tickCount - 1), Math.ceil(max / roundedStep) * roundedStep);
  const tickValues = Array.from({ length: tickCount }, (_, i) => {
    const level = tickCount - 1 - i;
    const value = level * roundedStep;
    return {
      value,
      y: 10 + (i * 80) / (tickCount - 1),
    };
  });
  const legendData =
    Number.isInteger(legendLimit) && legendLimit > 0 ? data.slice(0, legendLimit) : data;
  return (
    <div>
      <div style={{ overflowX: minWidthPx > 0 ? "auto" : "visible" }}>
        <svg
          viewBox="0 0 100 100"
          width="100%"
          height={height}
          style={{ minWidth: minWidthPx > 0 ? `${minWidthPx}px` : undefined, display: "block" }}
        >
        {showScale &&
          tickValues.map((t, idx) => (
            <g key={`tick-${idx}`}>
              <line
                x1={plotLeft}
                y1={t.y}
                x2={plotRight}
                y2={t.y}
                stroke={idx === tickValues.length - 1 ? "#d1d5db" : "#e5e7eb"}
                strokeWidth="0.8"
              />
              <text
                x={plotLeft - 1}
                y={t.y - 0.7}
                fontSize="2.6"
                fill="#6b7280"
                textAnchor="end"
              >
                {valueFormatter(t.value)}
              </text>
            </g>
          ))}
        {data.map((d, idx) => {
          const value = Number(d.value) || 0;
          const h = (value / roundedMax) * 80;
          const x = plotLeft + idx * barWidth + barGap / 2;
          const y = 90 - h;
          const w = Math.max(barWidth - barGap, 0.8);
          const label = String(d.label || "");
          return (
            <g key={`${d.label}-${idx}`}>
              <rect
                x={x}
                y={y}
                width={w}
                height={h}
                rx="2"
                fill={d.color || chartColors[idx % chartColors.length]}
              >
                <title>{label}</title>
              </rect>
            </g>
          );
        })}
        <line x1={plotLeft} y1="90" x2={plotRight} y2="90" stroke="#d1d5db" strokeWidth="1" />
        </svg>
      </div>
      <div style={{ display: "grid", gap: 6 }}>
        {legendData.map((d, idx) => (
          <div key={`${d.label}-bar-${idx}`} style={{ display: "flex", gap: 8, fontSize: 13 }}>
            <span
              style={{
                width: 10,
                height: 10,
                borderRadius: 999,
                background: d.color || chartColors[idx % chartColors.length],
                marginTop: 4,
              }}
            />
            <span style={{ flex: 1, color: "#4b5563" }}>{d.label}</span>
            <strong>{valueFormatter(Number(d.value) || 0)}</strong>
          </div>
        ))}
        {data.length > legendData.length && (
          <div style={{ fontSize: 12, color: "#6b7280" }}>+{data.length - legendData.length} mục khác</div>
        )}
      </div>
    </div>
  );
};

const LineChart = ({
  data,
  height = 140,
  valueFormatter = (v) => String(v),
  showScale = false,
  scaleTicks = 5,
  showPointLabels = false,
  legendLimit,
  leftPaddingPct,
  rightPaddingPct,
}) => {
  const max = Math.max(...data.map((d) => Number(d.value) || 0), 1);
  const plotLeft = Number.isFinite(leftPaddingPct)
    ? leftPaddingPct
    : showScale
      ? 14
      : 2;
  const plotRight = Number.isFinite(rightPaddingPct) ? rightPaddingPct : 98;
  const safePlotWidth = Math.max(plotRight - plotLeft, 1);
  const tickCount = Math.max(Number(scaleTicks) || 5, 2);
  const tickValues = Array.from({ length: tickCount }, (_, i) => {
    const ratio = (tickCount - 1 - i) / (tickCount - 1);
    const value = Math.round(max * ratio);
    return {
      value,
      y: 10 + (i * 80) / (tickCount - 1),
    };
  });
  const points = data
    .map((d, idx) => {
      const x = data.length > 1 ? plotLeft + (idx / (data.length - 1)) * safePlotWidth : (plotLeft + plotRight) / 2;
      const y = 90 - ((Number(d.value) || 0) / max) * 80;
      return `${x},${y}`;
    })
    .join(" ");
  const legendData =
    Number.isInteger(legendLimit) && legendLimit > 0 ? data.slice(0, legendLimit) : data;
  return (
    <div>
      <svg viewBox="0 0 100 100" width="100%" height={height}>
        {showScale &&
          tickValues.map((t, idx) => (
            <g key={`line-tick-${idx}`}>
              <line
                x1={plotLeft}
                y1={t.y}
                x2={plotRight}
                y2={t.y}
                stroke={idx === tickValues.length - 1 ? "#d1d5db" : "#e5e7eb"}
                strokeWidth="0.8"
              />
              <text
                x={plotLeft - 1}
                y={t.y - 0.7}
                fontSize="2.6"
                fill="#6b7280"
                textAnchor="end"
              >
                {valueFormatter(t.value)}
              </text>
            </g>
          ))}
        <polyline
          fill="none"
          stroke="#2563eb"
          strokeWidth="2"
          points={points}
        />
        {data.map((d, idx) => {
          const x = data.length > 1 ? plotLeft + (idx / (data.length - 1)) * safePlotWidth : (plotLeft + plotRight) / 2;
          const y = 90 - ((Number(d.value) || 0) / max) * 80;
          return (
            <g key={`${d.label}-${idx}`}>
              <circle cx={x} cy={y} r="2.5" fill="#2563eb" />
              {showPointLabels && (
                <text
                  x={x}
                  y={Math.max(7, y - 3)}
                  fontSize="2.5"
                  fill="#1f2937"
                  textAnchor="middle"
                >
                  {Math.round(Number(d.value) || 0)}
                </text>
              )}
            </g>
          );
        })}
        <line x1={plotLeft} y1="90" x2={plotRight} y2="90" stroke="#e5e7eb" strokeWidth="1" />
      </svg>
      <div style={{ display: "grid", gap: 6 }}>
        {legendData.map((d, idx) => (
          <div key={`${d.label}-line-${idx}`} style={{ display: "flex", gap: 8, fontSize: 12 }}>
            <span style={{ flex: 1, color: "#4b5563" }}>{d.label}</span>
            <strong>{valueFormatter(Number(d.value || 0))}</strong>
          </div>
        ))}
        {data.length > legendData.length && (
          <div style={{ fontSize: 12, color: "#6b7280" }}>+{data.length - legendData.length} mục khác</div>
        )}
      </div>
    </div>
  );
};

const RevenueMonthlyHeroChart = ({ data, height = 220, valueFormatter = (v) => String(v) }) => {
  if (!Array.isArray(data) || data.length === 0) {
    return <p style={{ margin: 0, color: "#6b7280" }}>Chưa có dữ liệu</p>;
  }
  const max = Math.max(...data.map((d) => Number(d.value) || 0), 1);
  const min = Math.min(...data.map((d) => Number(d.value) || 0), 0);
  const range = Math.max(max - min, 1);
  const left = 7;
  const right = 96;
  const top = 12;
  const bottom = 88;
  const plotWidth = right - left;
  const plotHeight = bottom - top;
  const points = data.map((d, idx) => {
    const ratioX = data.length > 1 ? idx / (data.length - 1) : 0;
    const ratioY = (Number(d.value) - min) / range;
    const x = left + ratioX * plotWidth;
    const y = bottom - ratioY * plotHeight;
    return { x, y, label: d.label, value: Number(d.value) || 0 };
  });
  const polyline = points.map((p) => `${p.x},${p.y}`).join(" ");
  const areaPath = `M ${left},${bottom} L ${polyline} L ${right},${bottom} Z`;
  const yTicks = Array.from({ length: 5 }, (_, i) => {
    const ratio = i / 4;
    const value = max - ratio * (max - min);
    const y = top + ratio * plotHeight;
    return { value, y };
  });
  const xTickIndexes = [0, Math.floor((data.length - 1) * 0.33), Math.floor((data.length - 1) * 0.66), data.length - 1]
    .filter((v, idx, arr) => arr.indexOf(v) === idx);
  const lastPoint = points[points.length - 1];
  return (
    <div style={{ display: "grid", gap: 8 }}>
      <svg viewBox="0 0 100 100" width="100%" height={height}>
        <defs>
          <linearGradient id="revenueAreaGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1d4ed8" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0.03" />
          </linearGradient>
        </defs>
        {yTicks.map((t, idx) => (
          <g key={`hero-y-${idx}`}>
            <line x1={left} y1={t.y} x2={right} y2={t.y} stroke="#e5e7eb" strokeWidth="0.8" />
            <text x={left - 1} y={t.y - 0.7} fontSize="2.5" fill="#6b7280" textAnchor="end">
              {valueFormatter(Math.round(t.value))}
            </text>
          </g>
        ))}
        <path d={areaPath} fill="url(#revenueAreaGradient)" />
        <polyline points={polyline} fill="none" stroke="#1d4ed8" strokeWidth="1.8" />
        {points.map((p, idx) => (
          <circle key={`hero-point-${idx}`} cx={p.x} cy={p.y} r={idx === points.length - 1 ? "1.8" : "1.2"} fill="#1e3a8a" />
        ))}
        {xTickIndexes.map((idx) => {
          const p = points[idx];
          if (!p) return null;
          return (
            <text key={`hero-x-${idx}`} x={p.x} y="96" fontSize="2.4" fill="#6b7280" textAnchor="middle">
              {p.label}
            </text>
          );
        })}
        <line x1={left} y1={bottom} x2={right} y2={bottom} stroke="#d1d5db" strokeWidth="1" />
      </svg>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12 }}>
        <span style={{ color: "#6b7280" }}>Cập nhật kỳ gần nhất: ngày {lastPoint?.label || "--"}</span>
        <strong style={{ color: "#1e3a8a" }}>{valueFormatter(lastPoint?.value || 0)}</strong>
      </div>
    </div>
  );
};

const RevenueComboChart = ({
  data,
  height = 340,
  barFormatter = (v) => String(v),
  lineFormatter = (v) => String(v),
  trendLabel = "Xu hướng (MA)",
}) => {
  if (!Array.isArray(data) || data.length === 0) {
    return <p style={{ margin: 0, color: "#6b7280" }}>Chưa có dữ liệu</p>;
  }
  return (
    <div style={{ width: "100%", height, minWidth: 0, display: "grid", gap: 8 }}>
      <ResponsiveContainer width="100%" height="100%">
        <RechartsComposedChart data={data} margin={{ top: 12, right: 16, left: 8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#6b7280" }} minTickGap={24} />
          <YAxis
            yAxisId="left"
            tickFormatter={formatCompactCurrency}
            tick={{ fontSize: 11, fill: "#6b7280" }}
            width={52}
          />
          <YAxis
            yAxisId="right"
            orientation="right"
            tickFormatter={formatCompactCurrency}
            tick={{ fontSize: 11, fill: "#6b7280" }}
            width={52}
          />
          <Tooltip
            formatter={(value, name) => {
              if (name === trendLabel) return [lineFormatter(Number(value) || 0), name];
              return [barFormatter(Number(value) || 0), name];
            }}
          />
          <RechartsBar yAxisId="left" dataKey="revenue" name="Doanh thu" fill="#93c5fd" radius={[4, 4, 0, 0]} />
          <RechartsLine
            yAxisId="right"
            type="monotone"
            dataKey="trend"
            name={trendLabel}
            stroke="#1d4ed8"
            strokeWidth={2.5}
            dot={{ r: 2 }}
            activeDot={{ r: 4 }}
          />
        </RechartsComposedChart>
      </ResponsiveContainer>
      <div style={{ display: "flex", gap: 14, alignItems: "center", fontSize: 12, color: "#4b5563" }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <span style={{ width: 10, height: 10, borderRadius: 2, background: "#93c5fd" }} />
          Doanh thu
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <span style={{ width: 10, height: 2, background: "#1d4ed8" }} />
          {trendLabel}
        </span>
        <span style={{ marginLeft: "auto", fontWeight: 600 }}>{lineFormatter(data[data.length - 1]?.trend || 0)}</span>
      </div>
    </div>
  );
};

const Revenue30DaysRecharts = ({ data, height = 380 }) => {
  if (!Array.isArray(data) || data.length === 0) {
    return <p style={{ margin: 0, color: "#6b7280" }}>Chưa có dữ liệu</p>;
  }
  return (
    <div style={{ width: "100%", height, minWidth: 0 }}>
      <ResponsiveContainer width="100%" height="100%">
        <RechartsLineChart
          data={data}
          margin={{ top: 12, right: 16, left: 8, bottom: 8 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: "#6b7280" }}
            minTickGap={24}
          />
          <YAxis
            tickFormatter={formatCompactCurrency}
            tick={{ fontSize: 11, fill: "#6b7280" }}
            width={52}
          />
          <Tooltip
            formatter={(value) => [formatRoomPrice(Number(value) || 0, "USD"), "Doanh thu"]}
            labelFormatter={(label) => `Ngày ${label}`}
          />
          <RechartsLine
            type="monotone"
            dataKey="value"
            stroke="#2563eb"
            strokeWidth={3}
            dot={{ r: 2 }}
            activeDot={{ r: 5 }}
          />
        </RechartsLineChart>
      </ResponsiveContainer>
    </div>
  );
};

const RevenueByMonthRecharts = ({ data, height = 280 }) => {
  if (!Array.isArray(data) || data.length === 0) {
    return <p style={{ margin: 0, color: "#6b7280" }}>Chưa có dữ liệu</p>;
  }
  return (
    <div style={{ width: "100%", height, minWidth: 0 }}>
      <ResponsiveContainer width="100%" height="100%">
        <RechartsComposedChart data={data} margin={{ top: 12, right: 16, left: 8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#6b7280" }} minTickGap={18} />
          <YAxis tickFormatter={formatCompactCurrency} tick={{ fontSize: 11, fill: "#6b7280" }} width={52} />
          <Tooltip formatter={(value) => [formatRoomPrice(Number(value) || 0, "USD"), "Doanh thu"]} />
          <RechartsBar dataKey="value" fill="#60a5fa" radius={[4, 4, 0, 0]} />
        </RechartsComposedChart>
      </ResponsiveContainer>
    </div>
  );
};

const StatsLineRecharts = ({
  data,
  height = 340,
  valueFormatter = (v) => String(v),
  tooltipLabel = "Giá trị",
  axisFormatter = formatCompactCurrency,
}) => {
  if (!Array.isArray(data) || data.length === 0) {
    return <p style={{ margin: 0, color: "#6b7280" }}>Chưa có dữ liệu</p>;
  }
  return (
    <div style={{ width: "100%", height, minWidth: 0 }}>
      <ResponsiveContainer width="100%" height="100%">
        <RechartsLineChart data={data} margin={{ top: 12, right: 16, left: 8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#6b7280" }} minTickGap={18} />
          <YAxis tickFormatter={axisFormatter} tick={{ fontSize: 11, fill: "#6b7280" }} width={52} />
          <Tooltip formatter={(value) => [valueFormatter(Number(value) || 0), tooltipLabel]} />
          <RechartsLine type="monotone" dataKey="value" stroke="#2563eb" strokeWidth={2.5} dot={{ r: 2 }} activeDot={{ r: 4 }} />
        </RechartsLineChart>
      </ResponsiveContainer>
    </div>
  );
};

const StatsBarRecharts = ({
  data,
  height = 340,
  valueFormatter = (v) => String(v),
  tooltipLabel = "Giá trị",
  axisFormatter = formatCompactCurrency,
}) => {
  if (!Array.isArray(data) || data.length === 0) {
    return <p style={{ margin: 0, color: "#6b7280" }}>Chưa có dữ liệu</p>;
  }
  return (
    <div style={{ width: "100%", height, minWidth: 0 }}>
      <ResponsiveContainer width="100%" height="100%">
        <RechartsBarChart data={data} margin={{ top: 12, right: 16, left: 8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#6b7280" }} minTickGap={18} />
          <YAxis tickFormatter={axisFormatter} tick={{ fontSize: 11, fill: "#6b7280" }} width={52} />
          <Tooltip formatter={(value) => [valueFormatter(Number(value) || 0), tooltipLabel]} />
          <RechartsBar dataKey="value" radius={[4, 4, 0, 0]}>
            {data.map((d, idx) => (
              <RechartsCell key={`stats-bar-cell-${idx}`} fill={d.color || chartColors[idx % chartColors.length]} />
            ))}
          </RechartsBar>
        </RechartsBarChart>
      </ResponsiveContainer>
    </div>
  );
};

const StatsHorizontalBarRecharts = ({
  data,
  height = 340,
  valueFormatter = (v) => String(v),
  tooltipLabel = "Giá trị",
  axisFormatter = formatCompactCurrency,
}) => {
  if (!Array.isArray(data) || data.length === 0) {
    return <p style={{ margin: 0, color: "#6b7280" }}>Chưa có dữ liệu</p>;
  }
  const adaptiveHeight = Math.max(260, Math.min(height, data.length * 42 + 90));
  return (
    <div style={{ width: "100%", height: adaptiveHeight, minWidth: 0 }}>
      <ResponsiveContainer width="100%" height="100%">
        <RechartsBarChart
          data={data}
          layout="vertical"
          margin={{ top: 12, right: 16, left: 16, bottom: 8 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis type="number" tickFormatter={axisFormatter} tick={{ fontSize: 11, fill: "#6b7280" }} />
          <YAxis type="category" dataKey="label" width={140} tick={{ fontSize: 11, fill: "#6b7280" }} />
          <Tooltip formatter={(value) => [valueFormatter(Number(value) || 0), tooltipLabel]} />
          <RechartsBar dataKey="value" radius={[0, 4, 4, 0]}>
            {data.map((d, idx) => (
              <RechartsCell key={`stats-hbar-cell-${idx}`} fill={d.color || chartColors[idx % chartColors.length]} />
            ))}
          </RechartsBar>
        </RechartsBarChart>
      </ResponsiveContainer>
    </div>
  );
};

const StatsDonutRecharts = ({ data, height = 320, valueFormatter = (v) => String(v) }) => {
  if (!Array.isArray(data) || data.length === 0) {
    return <p style={{ margin: 0, color: "#6b7280" }}>Chưa có dữ liệu</p>;
  }
  return (
    <div style={{ width: "100%", minWidth: 0, display: "grid", gap: 10 }}>
      <div style={{ width: "100%", height }}>
        <ResponsiveContainer width="100%" height="100%">
          <RechartsPieChart>
            <Tooltip formatter={(value, name) => [valueFormatter(Number(value) || 0), String(name || "")]} />
            <RechartsPie data={data} dataKey="value" nameKey="label" innerRadius="58%" outerRadius="82%">
              {data.map((d, idx) => (
                <RechartsCell key={`stats-donut-cell-${idx}`} fill={d.color || chartColors[idx % chartColors.length]} />
              ))}
            </RechartsPie>
          </RechartsPieChart>
        </ResponsiveContainer>
      </div>
      <div style={{ display: "grid", gap: 6 }}>
        {data.slice(0, 8).map((d, idx) => (
          <div key={`stats-donut-legend-${idx}`} style={{ display: "flex", gap: 8, fontSize: 12 }}>
            <span style={{ width: 10, height: 10, borderRadius: 999, background: d.color || chartColors[idx % chartColors.length], marginTop: 3 }} />
            <span style={{ flex: 1, color: "#4b5563" }}>{d.label}</span>
            <strong>{valueFormatter(Number(d.value) || 0)}</strong>
          </div>
        ))}
      </div>
    </div>
  );
};

const AddonUsagePieRecharts = ({ data, height = 340 }) => {
  if (!Array.isArray(data) || data.length === 0) {
    return <p style={{ margin: 0, color: "#6b7280" }}>Chưa có dữ liệu</p>;
  }

  const topItem = data[0];
  const legendItems = data.slice(0, 8);

  return (
    <div style={{ width: "100%", minWidth: 0, display: "grid", gap: 10 }}>
      <div style={{ width: "100%", height }}>
        <ResponsiveContainer width="100%" height="100%">
          <RechartsPieChart>
            <Tooltip
              formatter={(value, name, payload) => [
                `${Number(value).toFixed(1)}%`,
                `${String(name || "")}${payload?.payload?.usageCount ? ` • ${payload.payload.usageCount} lượt` : ""}`,
              ]}
            />
            <RechartsPie
              data={data}
              dataKey="value"
              nameKey="label"
              innerRadius="58%"
              outerRadius="82%"
              paddingAngle={2}
              stroke="#fff"
              strokeWidth={1}
            >
              {data.map((item, idx) => (
                <RechartsCell
                  key={`addon-pie-cell-${item.label}-${idx}`}
                  fill={item.color || chartColors[idx % chartColors.length]}
                  stroke="#ffffff"
                  strokeWidth={1}
                />
              ))}
            </RechartsPie>
          </RechartsPieChart>
        </ResponsiveContainer>
      </div>

      <div style={{ display: "grid", gap: 6 }}>
        {legendItems.map((item, idx) => (
          <div key={`addon-pie-legend-${item.label}-${idx}`} style={{ display: "flex", gap: 8, fontSize: 12 }}>
            <span
              style={{
                width: 10,
                height: 10,
                borderRadius: 999,
                background: item.color || chartColors[idx % chartColors.length],
                marginTop: 3,
              }}
            />
            <span style={{ flex: 1, color: "#4b5563" }}>{item.aiLabel || item.label}</span>
            <strong>{Number(item.value).toFixed(1)}%</strong>
          </div>
        ))}
      </div>

      {topItem ? (
        <div style={{ fontSize: 12, color: "#4b5563" }}>
          Top dịch vụ: <strong style={{ color: "#111827" }}>{topItem.aiLabel || topItem.label}</strong> (
          <strong style={{ color: "#111827" }}>{Number(topItem.value).toFixed(1)}%</strong>)
        </div>
      ) : null}
    </div>
  );
};

const toMonthKey = (value) => {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return null;
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
};

const formatCompactCurrency = (value) => {
  const num = Number(value) || 0;
  const abs = Math.abs(num);
  if (abs >= 1_000_000_000) return `${(num / 1_000_000_000).toFixed(1)}B`;
  if (abs >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return `${Math.round(num)}`;
};

const formatAmenityTypeVi = (type) => {
  const normalized = String(type || "").toLowerCase().trim();
  if (!normalized) return "--";
  if (normalized === "free") return "Miễn phí";
  if (normalized === "paid" || normalized === "extra") return "Có phí";
  if (normalized === "room") return "Tiện ích phòng";
  if (normalized === "service") return "Dịch vụ";
  return type;
};

const normalizeServiceKey = (value) =>
  String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

const AdminDashboard = () => {
  const [bookings] = useState([]);
  const [viewMode, setViewMode] = useState("Chỉnh sửa");
  const [tab, setTab] = useState(EDIT_TABS[0]);
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [userError, setUserError] = useState(null);
  const [userRoleFilter, setUserRoleFilter] = useState("all"); // all | customer | staff | admin
  const [userForm, setUserForm] = useState({
    email: "",
    full_name: "",
    phone: "",
    role: "customer",
    password: "",
  });
  const [rooms, setRooms] = useState([]);
  const [roomItems, setRoomItems] = useState([]);
  const [roomItemsLoading, setRoomItemsLoading] = useState(false);
  const [roomStats, setRoomStats] = useState([]);
  const [roomStatsLoading, setRoomStatsLoading] = useState(false);
  const [roomStatsError, setRoomStatsError] = useState(null);
  const [roomStatsFilter, setRoomStatsFilter] = useState("all"); // all | topRevenue | topBooking
  const [amenityStats, setAmenityStats] = useState([]);
  const [amenityStatsLoading, setAmenityStatsLoading] = useState(false);
  const [amenityStatsError, setAmenityStatsError] = useState(null);
  const [addonCatalog, setAddonCatalog] = useState([]);
  const [addonCatalogLoading, setAddonCatalogLoading] = useState(false);
  const [addonCatalogError, setAddonCatalogError] = useState(null);
  const [amenitySort, setAmenitySort] = useState("booking"); // booking | name
  const [customerStats, setCustomerStats] = useState([]);
  const [customerStatsLoading, setCustomerStatsLoading] = useState(false);
  const [customerStatsError, setCustomerStatsError] = useState(null);
  const [customerSort, setCustomerSort] = useState("booking"); // booking | revenue | name
  const [seasonalPricing, setSeasonalPricing] = useState([]);
  const [seasonalLoading, setSeasonalLoading] = useState(false);
  const [seasonalError, setSeasonalError] = useState(null);
  const [seasonalForm, setSeasonalForm] = useState({
    room_type_id: "",
    start_date: "",
    end_date: "",
    price_override: "",
    price_multiplier: "",
    name: "",
    note: "",
    is_active: true,
  });
  const [monthRange, setMonthRange] = useState(() => {
    const now = new Date();
    const end = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const startDate = new Date(now);
    startDate.setMonth(startDate.getMonth() - 2);
    const start = `${startDate.getFullYear()}-${String(startDate.getMonth() + 1).padStart(2, "0")}`;
    return { start, end };
  });
  const [statsGrain, setStatsGrain] = useState("month");
  const [statsYear, setStatsYear] = useState(new Date().getFullYear());
  const [revenueLineDays, setRevenueLineDays] = useState(30);
  const [revenueLineYear, setRevenueLineYear] = useState(new Date().getFullYear());
  const [revenueMonthlyWindow, setRevenueMonthlyWindow] = useState(12);
  const [revenueMonthlyYear, setRevenueMonthlyYear] = useState(new Date().getFullYear());
  const [revenueComboDays, setRevenueComboDays] = useState(30);
  const [revenueComboYear, setRevenueComboYear] = useState(new Date().getFullYear());
  const [revenueComboTrendWindow, setRevenueComboTrendWindow] = useState(7);
  const [bookingTrendPoints, setBookingTrendPoints] = useState(12);
  const [bookingRoomTypeTopN, setBookingRoomTypeTopN] = useState(8);
  const [bookingDensityPoints, setBookingDensityPoints] = useState(16);
  const [cancellationTrendPoints, setCancellationTrendPoints] = useState(12);
  const [cancellationTopN, setCancellationTopN] = useState(8);
  const [chartStats, setChartStats] = useState({
    revenue_over_time: [],
    revenue_daily: [],
    bookings_over_time_by_room_type: [],
    addon_usage: [],
    cancellations_over_time: [],
    first_booking_year: new Date().getFullYear(),
    current_year: new Date().getFullYear(),
  });
  const [chartStatsLoading, setChartStatsLoading] = useState(false);
  const [chartStatsError, setChartStatsError] = useState(null);
  const [revenueYearCache, setRevenueYearCache] = useState({});
  const [revenueYearLoading, setRevenueYearLoading] = useState({});
  const [revenueYearError, setRevenueYearError] = useState({});
  const filteredUsers = useMemo(() => {
    if (userRoleFilter === "all") return users;
    return users.filter((u) => (u.role || "customer") === userRoleFilter);
  }, [users, userRoleFilter]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [form, setForm] = useState(emptyRoom);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const [itemForm, setItemForm] = useState({
    room_number: "",
    floor: "",
    status: "available",
    room_type_id: "",
    featureSelections: [],
    image: "",
  });
  const [selectedItemId, setSelectedItemId] = useState(null);
  const [savingItem, setSavingItem] = useState(false);
  const [deleteItemBusy, setDeleteItemBusy] = useState(false);
  const [selectedRoomTypeFilterId, setSelectedRoomTypeFilterId] = useState(null);
  const { amenities: dbAmenities } = useAmenities();
  const loadedScopeRef = useRef({
    users: false,
    rooms: false,
    roomItems: false,
    roomStats: false,
    amenityStats: false,
    addonCatalog: false,
    customerStats: false,
    seasonalPricing: false,
    chartStatsKeys: new Set(),
  });
  const featureChoices = useMemo(
    () => [
      "city view",
      "first floor",
      "window",
      "TV",
      "tủ lạnh",
      "máy lạnh",
      "chăn",
      "gối",
      "đệm",
      "giường",
      "đèn phòng",
      "mới 100%",
      "đã sửa chữa",
      "tân trang",
    ],
    []
  );

  const isEditing = useMemo(() => !!selectedId, [selectedId]);
  const roomCountByType = useMemo(() => {
    const map = {};
    (roomItems || []).forEach((ri) => {
      const typeId = ri.room_type_id || ri.room_type?.room_type_id || ri.room_type?.id;
      if (typeId === undefined || typeId === null) return;
      const key = String(typeId);
      map[key] = (map[key] || 0) + 1;
    });
    return map;
  }, [roomItems]);
  const roomTypeListData = useMemo(() => {
    return (rooms || [])
      .map((rt) => {
        const id = rt.room_type_id || rt.id;
        return {
          id,
          name: rt.name || `Loại phòng #${id}`,
          price: Number(rt.base_price || 0),
          totalRooms: roomCountByType[String(id)] || 0,
        };
      });
  }, [rooms, roomCountByType]);
  const roomListData = useMemo(() => {
    return (roomItems || [])
      .filter((ri) => {
        const typeId = ri.room_type_id || ri.room_type?.room_type_id || ri.room_type?.id;
        if (selectedRoomTypeFilterId && String(typeId || "") !== String(selectedRoomTypeFilterId)) {
          return false;
        }
        return true;
      })
      .map((ri) => {
        const typeId = ri.room_type_id || ri.room_type?.room_type_id || ri.room_type?.id;
        const roomType = (rooms || []).find(
          (rt) => String(rt.room_type_id || rt.id) === String(typeId || "")
        );
        return {
          id: ri.room_id || ri.id,
          code: ri.room_number || `P${ri.room_id || ri.id || ""}`,
          typeName: roomType?.name || ri.room_type?.name || "--",
          status: ri.status || "available",
          price: roomType?.base_price || null,
          raw: ri,
        };
      });
  }, [roomItems, rooms, selectedRoomTypeFilterId]);

  const fetchUsers = async (opts = {}) => {
    const force = opts?.force === true;
    if (!force && loadedScopeRef.current.users) return true;
    setUsersLoading(true);
    const res = await listUsers();
    if (res.success) {
      const data = Array.isArray(res.data) ? res.data : res.data.results || [];
      setUsers(data);
      setUserError(null);
      loadedScopeRef.current.users = true;
    } else {
      setUserError(res.error);
    }
    setUsersLoading(false);
    return res.success;
  };

  const fetchRooms = async (opts = {}) => {
    const force = opts?.force === true;
    if (!force && loadedScopeRef.current.rooms) return true;
    setLoading(true);
    const res = await getRooms();
    if (res.success) {
      const data = Array.isArray(res.data)
        ? res.data
        : res.data.results || [];
      setRooms(data);
      setError(null);
      loadedScopeRef.current.rooms = true;
    } else {
      setError(res.error);
    }
    setLoading(false);
    return res.success;
  };

  const fetchRoomItems = async (opts = {}) => {
    const force = opts?.force === true;
    if (!force && loadedScopeRef.current.roomItems) return true;
    setRoomItemsLoading(true);
    const res = await listRoomItems();
    if (res.success) {
      const data = Array.isArray(res.data) ? res.data : res.data.results || [];
      setRoomItems(data);
      loadedScopeRef.current.roomItems = true;
    } else {
      setError(res.error);
    }
    setRoomItemsLoading(false);
    return res.success;
  };

  const fetchRoomStats = async (opts = {}) => {
    const force = opts?.force === true;
    if (!force && loadedScopeRef.current.roomStats) return true;
    setRoomStatsLoading(true);
    const res = await getRoomStats();
    if (res.success) {
      const data = Array.isArray(res.data) ? res.data : [];
      setRoomStats(data);
      setRoomStatsError(null);
      loadedScopeRef.current.roomStats = true;
    } else {
      setRoomStatsError(res.error);
    }
    setRoomStatsLoading(false);
    return res.success;
  };

  const fetchAmenityStats = async (opts = {}) => {
    const force = opts?.force === true;
    if (!force && loadedScopeRef.current.amenityStats) return true;
    setAmenityStatsLoading(true);
    const res = await getAmenityStats();
    if (res.success) {
      const data = Array.isArray(res.data) ? res.data : [];
      setAmenityStats(data);
      setAmenityStatsError(null);
      loadedScopeRef.current.amenityStats = true;
    } else {
      setAmenityStatsError(res.error);
    }
    setAmenityStatsLoading(false);
    return res.success;
  };

  const fetchAddonCatalog = async (opts = {}) => {
    const force = opts?.force === true;
    if (!force && loadedScopeRef.current.addonCatalog) return true;
    setAddonCatalogLoading(true);
    const res = await listAddons();
    if (res.success) {
      const data = Array.isArray(res.data) ? res.data : res.data?.results || [];
      setAddonCatalog(data);
      setAddonCatalogError(null);
      loadedScopeRef.current.addonCatalog = true;
    } else {
      setAddonCatalogError(res.error);
    }
    setAddonCatalogLoading(false);
    return res.success;
  };

  const fetchCustomerStats = async (opts = {}) => {
    const force = opts?.force === true;
    if (!force && loadedScopeRef.current.customerStats) return true;
    setCustomerStatsLoading(true);
    const res = await getBookingCustomerStats();
    if (res.success) {
      const data = Array.isArray(res.data) ? res.data : [];
      setCustomerStats(data);
      setCustomerStatsError(null);
      loadedScopeRef.current.customerStats = true;
    } else {
      setCustomerStatsError(res.error);
    }
    setCustomerStatsLoading(false);
    return res.success;
  };

  const fetchSeasonalPricing = async (opts = {}) => {
    const force = opts?.force === true;
    if (!force && loadedScopeRef.current.seasonalPricing) return true;
    setSeasonalLoading(true);
    try {
      const response = await apiClient.get("/seasonal-pricing/");
      const data = Array.isArray(response.data) ? response.data : response.data.results || [];
      setSeasonalPricing(data);
      setSeasonalError(null);
      loadedScopeRef.current.seasonalPricing = true;
      return true;
    } catch (err) {
      setSeasonalError(err.response?.data || err.message);
      return false;
    } finally {
      setSeasonalLoading(false);
    }
  };

  const fetchChartStats = async (grain = statsGrain, year = statsYear, force = false) => {
    const chartKey = `${grain}-${year}`;
    if (!force && loadedScopeRef.current.chartStatsKeys.has(chartKey)) return true;
    setChartStatsLoading(true);
    try {
      const response = await apiClient.get(`/admin-reports/charts/?grain=${grain}&year=${year}`);
      setChartStats({
        revenue_over_time: response.data?.revenue_over_time || [],
        revenue_daily: response.data?.revenue_daily || [],
        bookings_over_time_by_room_type: response.data?.bookings_over_time_by_room_type || [],
        addon_usage: response.data?.addon_usage || [],
        cancellations_over_time: response.data?.cancellations_over_time || [],
        first_booking_year: Number(response.data?.first_booking_year) || new Date().getFullYear(),
        current_year: Number(response.data?.current_year) || new Date().getFullYear(),
      });
      setChartStatsError(null);
      loadedScopeRef.current.chartStatsKeys.add(chartKey);
      return true;
    } catch (err) {
      setChartStatsError(err.response?.data || err.message);
      return false;
    } finally {
      setChartStatsLoading(false);
    }
  };

  const fetchRevenueYearStats = async (year, opts = {}) => {
    const targetYear = Number(year);
    if (!targetYear) return false;
    const key = String(targetYear);
    const force = opts?.force === true;
    if (!force && revenueYearCache[key]) return true;
    setRevenueYearLoading((prev) => ({ ...prev, [key]: true }));
    try {
      const response = await apiClient.get(`/admin-reports/charts/?grain=month&year=${targetYear}`);
      setRevenueYearCache((prev) => ({
        ...prev,
        [key]: {
          revenue_over_time: response.data?.revenue_over_time || [],
          revenue_daily: response.data?.revenue_daily || [],
        },
      }));
      setRevenueYearError((prev) => ({ ...prev, [key]: null }));
      return true;
    } catch (err) {
      setRevenueYearError((prev) => ({ ...prev, [key]: err.response?.data || err.message }));
      return false;
    } finally {
      setRevenueYearLoading((prev) => ({ ...prev, [key]: false }));
    }
  };

  const handleSeasonalSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        room_type_id: Number(seasonalForm.room_type_id),
        start_date: seasonalForm.start_date,
        end_date: seasonalForm.end_date,
        price_override: seasonalForm.price_override ? Number(seasonalForm.price_override) : null,
        price_multiplier: seasonalForm.price_multiplier ? Number(seasonalForm.price_multiplier) : null,
        name: seasonalForm.name || null,
        note: seasonalForm.note || null,
        is_active: seasonalForm.is_active,
      };
      await apiClient.post("/seasonal-pricing/", payload);
      setSeasonalForm({
        room_type_id: "",
        start_date: "",
        end_date: "",
        price_override: "",
        price_multiplier: "",
        name: "",
        note: "",
        is_active: true,
      });
      fetchSeasonalPricing({ force: true });
    } catch (err) {
      setSeasonalError(err.response?.data || err.message);
    }
  };

  const handleSeasonalDelete = async (id) => {
    try {
      await apiClient.delete(`/seasonal-pricing/${id}/`);
      fetchSeasonalPricing({ force: true });
    } catch (err) {
      setSeasonalError(err.response?.data || err.message);
    }
  };

  const getRoomTypeName = (roomTypeId) => {
    const found = rooms.find((r) => String(r.id || r.room_type_id) === String(roomTypeId));
    return found?.name || `Loại phòng #${roomTypeId}`;
  };


  useEffect(() => {
    setTab(viewMode === "Chỉnh sửa" ? EDIT_TABS[0] : STATS_TABS[0]);
  }, [viewMode]);
  useEffect(() => {
    if (viewMode === "Chỉnh sửa" && !EDIT_TABS.includes(tab)) {
      setTab(EDIT_TABS[0]);
    }
  }, [viewMode, tab]);

  useEffect(() => {
    const loadDataByCurrentTab = async () => {
      if (viewMode === "Chỉnh sửa") {
        if (tab === "Phòng & Giá") {
          await Promise.all([fetchRooms(), fetchRoomItems(), fetchSeasonalPricing()]);
          return;
        }
        if (tab === "Dịch vụ") {
          await Promise.all([fetchAmenityStats(), fetchAddonCatalog()]);
          return;
        }
        if (tab === "Hệ thống & Users") {
          await fetchUsers();
          return;
        }
      }

      if (viewMode === "Thống kê") {
        // Metrics header in Thống kê uses roomItems for occupancy.
        await fetchRoomItems();
      }
    };

    loadDataByCurrentTab();
  }, [viewMode, tab]);

  useEffect(() => {
    if (viewMode !== "Thống kê") return;
    fetchChartStats(statsGrain, statsYear);
  }, [viewMode, statsGrain, statsYear]);

  const filteredRoomStats = useMemo(() => {
    if (!Array.isArray(roomStats) || roomStats.length === 0) return [];
    const arr = [...roomStats];
    if (roomStatsFilter === "topRevenue") {
      return arr.sort(
        (a, b) => Number(b.total_revenue || 0) - Number(a.total_revenue || 0)
      );
    }
    if (roomStatsFilter === "topBooking") {
      return arr.sort(
        (a, b) => Number(b.booking_count || 0) - Number(a.booking_count || 0)
      );
    }
    return arr;
  }, [roomStats, roomStatsFilter]);

  const sortedAmenityStats = useMemo(() => {
    const arr = Array.isArray(amenityStats) ? [...amenityStats] : [];
    if (amenitySort === "name") {
      return arr.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
    }
    // default: booking count desc
    return arr.sort((a, b) => Number(b.booking_count || 0) - Number(a.booking_count || 0));
  }, [amenityStats, amenitySort]);

  const unifiedServiceRows = useMemo(() => {
    const usageCountMap = new Map();
    (amenityStats || []).forEach((item) => {
      const name = item?.name || item?.code || "";
      const bookingCount = Number(item?.booking_count || 0);
      if (!name) return;
      const keys = new Set([normalizeServiceKey(name), normalizeServiceKey(translateAmenityLabel(name))]);
      keys.forEach((key) => {
        if (!key) return;
        usageCountMap.set(key, Math.max(Number(usageCountMap.get(key) || 0), bookingCount));
      });
    });

    const byName = new Map();
    const mergeRow = (name, payload = {}) => {
      const normalizedName = String(name || "").trim();
      if (!normalizedName) return;
      const key = normalizeServiceKey(normalizedName);
      if (!key) return;
      const prev = byName.get(key) || {
        key,
        name: normalizedName,
        type: payload.type || "service",
        fromAmenity: false,
        fromAddon: false,
        isActive: true,
        price: null,
        currency: "VND",
      };
      byName.set(key, {
        ...prev,
        ...payload,
        name: prev.name || normalizedName,
        fromAmenity: prev.fromAmenity || payload.fromAmenity === true,
        fromAddon: prev.fromAddon || payload.fromAddon === true,
        isActive: payload.isActive === undefined ? prev.isActive : payload.isActive,
      });
    };

    (dbAmenities || []).forEach((amenity) => {
      mergeRow(amenity?.name, {
        type: amenity?.type || "service",
        fromAmenity: true,
      });
    });

    (addonCatalog || []).forEach((addon) => {
      const addonPrice = Number(addon?.price);
      mergeRow(addon?.name, {
        type: addon?.type || "service",
        fromAddon: true,
        isActive: addon?.is_active !== false,
        price: Number.isFinite(addonPrice) ? addonPrice : null,
        currency: addon?.currency || "VND",
      });
    });

    const rows = Array.from(byName.values()).map((row) => {
      const translatedName = translateAmenityLabel(row.name || "");
      const bookingCount = Math.max(
        Number(usageCountMap.get(normalizeServiceKey(row.name)) || 0),
        Number(usageCountMap.get(normalizeServiceKey(translatedName)) || 0)
      );
      return {
        ...row,
        booking_count: bookingCount,
      };
    });

    if (amenitySort === "name") {
      return rows.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
    }
    return rows.sort(
      (a, b) =>
        Number(b.booking_count || 0) - Number(a.booking_count || 0) ||
        Number(b.price || 0) - Number(a.price || 0)
    );
  }, [amenityStats, dbAmenities, addonCatalog, amenitySort]);

  const sortedCustomerStats = useMemo(() => {
    const arr = Array.isArray(customerStats) ? [...customerStats] : [];
    if (customerSort === "revenue") {
      return arr.sort((a, b) => Number(b.total_revenue || 0) - Number(a.total_revenue || 0));
    }
    if (customerSort === "name") {
      return arr.sort((a, b) => (a.guest_full_name || a.guest_email || "").localeCompare(b.guest_full_name || b.guest_email || ""));
    }
    // default: booking count desc
    return arr.sort((a, b) => Number(b.booking_count || 0) - Number(a.booking_count || 0));
  }, [customerStats, customerSort]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((f) => ({
      ...f,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleEdit = (room) => {
    setSelectedId(room.room_type_id || room.id);
    setForm({
      name: room.name || "",
      slug: room.slug || "",
      area: room.area || "",
      type: room.type || "Room",
      stars: room.stars || 4,
      description: room.description || "",
      base_price: room.base_price || "",
      currency: room.currency || "USD",
      max_adults: room.max_adults || 2,
      max_children: room.max_children || 0,
      breakfast_included: room.breakfast_included || false,
    });
  };

  const handleReset = () => {
    setSelectedId(null);
    setForm(emptyRoom);
    setError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      name: form.name,
      slug: form.slug || form.name?.toLowerCase().replace(/\s+/g, "-"),
      area: form.area,
      type: form.type,
      stars: Number(form.stars) || 0,
      description: form.description,
      base_price: Number(form.base_price) || 0,
      currency: form.currency || "USD",
      max_adults: Number(form.max_adults) || 1,
      max_children: Number(form.max_children) || 0,
      breakfast_included: !!form.breakfast_included,
    };

    let res;
    if (isEditing) {
      res = await updateRoom(selectedId, payload);
    } else {
      res = await createRoom(payload);
    }

    if (res.success) {
      await fetchRooms({ force: true });
      handleReset();
    } else {
      setError(res.error?.message || res.error?.detail || "Lưu thất bại");
    }
    setSaving(false);
  };

  const handleDelete = async (id) => {
    setDeleteBusy(true);
    const res = await deleteRoom(id);
    if (res.success) {
      await fetchRooms({ force: true });
      if (selectedId === id) handleReset();
    } else {
      setError(res.error?.message || res.error?.detail || "Xóa thất bại");
    }
    setDeleteBusy(false);
  };

  const handleEditItem = (item) => {
    setSelectedItemId(item.room_id || item.id);
    setItemForm({
      room_number: item.room_number || "",
      floor: item.floor || "",
      status: item.status || "available",
      room_type_id: item.room_type?.room_type_id || item.room_type_id || "",
      featureSelections: (item.feature || item.meta?.feature || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      image: item.image || item.meta?.image || "",
    });
  };

  const resetItem = () => {
    setSelectedItemId(null);
    setItemForm({
      room_number: "",
      floor: "",
      status: "available",
      room_type_id: "",
      featureSelections: [],
      image: "",
    });
  };
  const openAddRoomTypePanel = () => {
    handleReset();
  };
  const openAddRoomPanel = () => {
    resetItem();
    if (selectedRoomTypeFilterId) {
      setItemForm((prev) => ({ ...prev, room_type_id: String(selectedRoomTypeFilterId) }));
    }
  };

  const submitItem = async (e) => {
    e.preventDefault();
    setSavingItem(true);
    const payload = {
      room_number: itemForm.room_number,
      floor: itemForm.floor ? Number(itemForm.floor) : null,
      status: itemForm.status || "available",
      room_type_id: itemForm.room_type_id
        ? Number(itemForm.room_type_id)
        : null,
      feature: (itemForm.featureSelections || []).join(", "),
      image: itemForm.image || "",
    };
    let res;
    if (selectedItemId) {
      res = await updateRoomItem(selectedItemId, payload);
    } else {
      res = await createRoomItem(payload);
    }
    if (res.success) {
      await fetchRoomItems({ force: true });
      resetItem();
    } else {
      setError(res.error?.message || res.error?.detail || "Lưu thất bại");
    }
    setSavingItem(false);
  };

  const deleteItem = async (id) => {
    setDeleteItemBusy(true);
    const res = await deleteRoomItem(id);
    if (res.success) {
      await fetchRoomItems({ force: true });
      if (selectedItemId === id) resetItem();
    } else {
      setError(res.error?.message || res.error?.detail || "Xóa thất bại");
    }
    setDeleteItemBusy(false);
  };

  const updateUserRole = async (id, role) => {
    const res = await updateUserProfile(id, { role });
    if (res.success) {
      await fetchUsers({ force: true });
    } else {
      alert(res.error?.message || res.error?.detail || "Cập nhật người dùng thất bại");
    }
  };

  const deleteUser = async (id) => {
    if (!confirm("Xóa user này?")) return;
    const res = await deleteUserProfile(id);
    if (res.success) {
      await fetchUsers({ force: true });
    } else {
      alert(res.error?.message || res.error?.detail || "Xóa user thất bại");
    }
  };

  const availableStatsYears = useMemo(() => {
    const years = [];
    const nowYear = new Date().getFullYear();
    const minYear = Number(chartStats.first_booking_year) || nowYear;
    const current = Number(chartStats.current_year) || nowYear;
    for (let y = current; y >= minYear; y -= 1) {
      years.push(y);
    }
    return years;
  }, [chartStats.first_booking_year, chartStats.current_year]);

  useEffect(() => {
    if (!availableStatsYears.length) return;
    if (!availableStatsYears.includes(Number(statsYear))) {
      setStatsYear(availableStatsYears[0]);
    }
  }, [availableStatsYears, statsYear]);

  useEffect(() => {
    if (!availableStatsYears.length) return;
    const fallbackYear = availableStatsYears[0];
    if (!availableStatsYears.includes(Number(revenueLineYear))) {
      setRevenueLineYear(fallbackYear);
    }
    if (!availableStatsYears.includes(Number(revenueMonthlyYear))) {
      setRevenueMonthlyYear(fallbackYear);
    }
    if (!availableStatsYears.includes(Number(revenueComboYear))) {
      setRevenueComboYear(fallbackYear);
    }
  }, [availableStatsYears, revenueLineYear, revenueMonthlyYear, revenueComboYear]);

  useEffect(() => {
    if (viewMode !== "Thống kê" || tab !== "Doanh thu theo thời gian") return;
    const uniqueYears = Array.from(
      new Set([revenueLineYear, revenueMonthlyYear, revenueComboYear].map((y) => Number(y)).filter(Boolean))
    );
    if (uniqueYears.length === 0) return;
    Promise.all(uniqueYears.map((y) => fetchRevenueYearStats(y)));
  }, [viewMode, tab, revenueLineYear, revenueMonthlyYear, revenueComboYear]);

  const rangeStartDate = useMemo(() => {
    if (!monthRange.start) return null;
    const [y, m] = monthRange.start.split("-").map((v) => Number(v));
    if (!y || !m) return null;
    return new Date(y, m - 1, 1);
  }, [monthRange]);

  const rangeEndDate = useMemo(() => {
    if (!monthRange.end) return null;
    const [y, m] = monthRange.end.split("-").map((v) => Number(v));
    if (!y || !m) return null;
    // exclusive end: first day of next month
    return new Date(y, m, 1);
  }, [monthRange]);

  const parseDate = (value) => {
    if (!value) return null;
    const dt = new Date(value);
    return Number.isNaN(dt.getTime()) ? null : dt;
  };

  const filterBookingsByRange = (list, pickDate) => {
    const start = rangeStartDate;
    const end = rangeEndDate;
    if (!start || !end) return list;
    return list.filter((b) => {
      const dt = parseDate(pickDate(b));
      if (!dt) return false;
      return dt >= start && dt < end;
    });
  };

  const bookingStatusSummaryData = useMemo(() => {
    const statusConfig = [
      { key: "pending", label: "Chờ xác nhận", color: "#f97316" },
      { key: "confirmed", label: "Đã xác nhận", color: "#2563eb" },
      { key: "cancelled", label: "Đã hủy", color: "#ef4444" },
      { key: "completed", label: "Hoàn tất", color: "#16a34a" },
    ];
    const map = new Map(statusConfig.map((s) => [s.key, 0]));
    const scoped = filterBookingsByRange(
      bookings,
      (b) => b.check_in_date || b.created_at || b.createdAt || b.created || ""
    );
    scoped.forEach((b) => {
      const key = b.status || "unknown";
      if (!map.has(key)) return;
      map.set(key, (map.get(key) || 0) + 1);
    });
    return statusConfig.map((s) => ({
      label: s.label,
      value: map.get(s.key) || 0,
      color: s.color,
    }));
  }, [bookings, rangeStartDate, rangeEndDate]);

  const roomStatusData = useMemo(() => {
    const statusConfig = [
      { key: "available", label: "Trống", color: "#22c55e" },
      { key: "occupied", label: "Đã đặt", color: "#2563eb" },
      { key: "maintenance", label: "Bảo trì", color: "#f59e0b" },
      { key: "cleaning", label: "Đang dọn dẹp", color: "#7c3aed" },
    ];
    const map = new Map(statusConfig.map((s) => [s.key, 0]));
    roomItems.forEach((ri) => {
      const key = ri.status || "unknown";
      if (!map.has(key)) return;
      map.set(key, (map.get(key) || 0) + 1);
    });
    return statusConfig.map((s) => ({
      label: s.label,
      value: map.get(s.key) || 0,
      color: s.color,
    }));
  }, [roomItems]);

  const currentMonthRevenueData = useMemo(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const dailyMap = new Map(Array.from({ length: daysInMonth }, (_, i) => [i + 1, 0]));
    const validStatuses = new Set(["confirmed", "checked_in", "completed"]);
    bookings.forEach((b) => {
      if (!validStatuses.has(b.status)) return;
      const dt = parseDate(b.check_in_date || b.created_at || b.createdAt || b.created || "");
      if (!dt) return;
      if (dt.getFullYear() !== y || dt.getMonth() !== m) return;
      const day = dt.getDate();
      dailyMap.set(day, (dailyMap.get(day) || 0) + (Number(b.total_price) || 0));
    });
    return Array.from(dailyMap.entries()).map(([day, value]) => ({
      label: String(day),
      value,
    }));
  }, [bookings]);

  const monthlyBookingCountData = useMemo(() => {
    const map = new Map();
    const scoped = filterBookingsByRange(bookings, (b) => b.check_in_date || b.created_at || "");
    scoped.forEach((b) => {
      const dateStr = b.check_in_date || b.created_at || b.createdAt || b.created || "";
      const key = toMonthKey(dateStr);
      if (!key) return;
      map.set(key, (map.get(key) || 0) + 1);
    });
    return Array.from(map.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([label, value]) => ({ label, value }));
  }, [bookings, rangeStartDate, rangeEndDate]);

  const monthlyCancelledData = useMemo(() => {
    const map = new Map();
    const scoped = filterBookingsByRange(bookings, (b) => b.created_at || b.createdAt || b.created || "");
    scoped.forEach((b) => {
      if (b.status !== "cancelled") return;
      const dateStr = b.created_at || b.createdAt || b.created || "";
      const key = toMonthKey(dateStr);
      if (!key) return;
      map.set(key, (map.get(key) || 0) + 1);
    });
    return Array.from(map.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([label, value]) => ({ label, value }));
  }, [bookings, rangeStartDate, rangeEndDate]);

  const amenityTopData = useMemo(() => {
    return sortedAmenityStats.slice(0, 8).map((a, idx) => ({
      label: a.name || a.code || `Tiện ích ${idx + 1}`,
      value: Number(a.booking_count) || 0,
      color: chartColors[idx % chartColors.length],
    }));
  }, [sortedAmenityStats]);

  const roomRevenueTopData = useMemo(() => {
    const arr = Array.isArray(roomStats) ? [...roomStats] : [];
    return arr
      .sort((a, b) => Number(b.total_revenue || 0) - Number(a.total_revenue || 0))
      .slice(0, 6)
      .map((r, idx) => ({
        label: r.room_number || r.room_id || `Phòng ${idx + 1}`,
        value: Number(r.total_revenue) || 0,
        color: chartColors[idx % chartColors.length],
      }));
  }, [roomStats]);

  const roomBookingTopData = useMemo(() => {
    const arr = Array.isArray(roomStats) ? [...roomStats] : [];
    return arr
      .sort((a, b) => Number(b.booking_count || 0) - Number(a.booking_count || 0))
      .slice(0, 6)
      .map((r, idx) => ({
        label: r.room_number || r.room_id || `Phòng ${idx + 1}`,
        value: Number(r.booking_count) || 0,
        color: chartColors[idx % chartColors.length],
      }));
  }, [roomStats]);

  const roomGuestTopData = useMemo(() => {
    const arr = Array.isArray(roomStats) ? [...roomStats] : [];
    return arr
      .sort((a, b) => Number(b.total_guests || 0) - Number(a.total_guests || 0))
      .slice(0, 6)
      .map((r, idx) => ({
        label: r.room_number || r.room_id || `Phòng ${idx + 1}`,
        value: Number(r.total_guests) || 0,
        color: chartColors[idx % chartColors.length],
      }));
  }, [roomStats]);

  const customerRevenueTopData = useMemo(() => {
    return sortedCustomerStats.slice(0, 6).map((c, idx) => ({
      label: c.guest_full_name || c.guest_email || `Người dùng ${c.user_id || idx + 1}`,
      value: Number(c.total_revenue) || 0,
      color: chartColors[idx % chartColors.length],
    }));
  }, [sortedCustomerStats]);

  const userRoleData = useMemo(() => {
    const map = new Map();
    users.forEach((u) => {
      const key = u.role || "customer";
      map.set(key, (map.get(key) || 0) + 1);
    });
    return Array.from(map.entries())
      .map(([label, value], idx) => ({
        label,
        value,
        color: chartColors[idx % chartColors.length],
      }))
      .sort((a, b) => b.value - a.value);
  }, [users]);

  const occupancyData = useMemo(() => {
    const total = roomItems.length;
    const occupied = roomItems.filter((ri) => ri.status === "occupied").length;
    if (!total) return [];
    const available = Math.max(total - occupied, 0);
    return [
      { label: "Đang có khách", value: occupied, color: "#ef4444" },
      { label: "Trống", value: available, color: "#22c55e" },
    ];
  }, [roomItems]);

  const occupancyRate = useMemo(() => {
    const total = roomItems.length;
    const occupied = roomItems.filter((ri) => ri.status === "occupied").length;
    if (!total) return 0;
    return Math.round((occupied / total) * 100);
  }, [roomItems]);

  const revenueTimeChartData = useMemo(() => {
    const source = Array.isArray(chartStats.revenue_over_time) ? chartStats.revenue_over_time : [];
    const values = source.map((x) => Number(x.revenue) || 0);
    const min = values.length ? Math.min(...values) : 0;
    const max = values.length ? Math.max(...values) : 0;
    return source.map((item) => {
      const value = Number(item.revenue) || 0;
      const ratio = max > min ? (value - min) / (max - min) : 1;
      const color = ratio > 0.66 ? "#16a34a" : ratio > 0.33 ? "#f59e0b" : "#ef4444";
      return {
        label: item.period || "--",
        value,
        color,
      };
    });
  }, [chartStats]);

  const bookingCountChartData = useMemo(() => {
    const source = Array.isArray(chartStats.bookings_over_time_by_room_type)
      ? chartStats.bookings_over_time_by_room_type
      : [];
    return source.slice(0, 30).map((item, idx) => ({
      label: `${item.period || "--"} · ${item.room_type || "Loại phòng"}`,
      value: Number(item.booking_count) || 0,
      color: chartColors[idx % chartColors.length],
    }));
  }, [chartStats]);
  const bookingTrendByPeriodData = useMemo(() => {
    const source = Array.isArray(chartStats.bookings_over_time_by_room_type)
      ? chartStats.bookings_over_time_by_room_type
      : [];
    const map = new Map();
    source.forEach((item) => {
      const key = item.period || "--";
      map.set(key, (map.get(key) || 0) + (Number(item.booking_count) || 0));
    });
    return Array.from(map.entries()).map(([label, value], idx) => ({
      label,
      value,
      color: chartColors[idx % chartColors.length],
    }));
  }, [chartStats]);
  const bookingByRoomTypeData = useMemo(() => {
    const source = Array.isArray(chartStats.bookings_over_time_by_room_type)
      ? chartStats.bookings_over_time_by_room_type
      : [];
    const map = new Map();
    source.forEach((item) => {
      const key = item.room_type || "Khác";
      map.set(key, (map.get(key) || 0) + (Number(item.booking_count) || 0));
    });
    return Array.from(map.entries())
      .map(([label, value], idx) => ({
        label,
        value,
        color: chartColors[idx % chartColors.length],
      }))
      .sort((a, b) => b.value - a.value);
  }, [chartStats]);

  const addonUsagePieData = useMemo(() => {
    const source = Array.isArray(chartStats.addon_usage) ? chartStats.addon_usage : [];
    if (!source.length) return [];

    const sorted = source
      .map((item, idx) => ({
        label: item.addon || "Dịch vụ",
        value: Number(item.usage_rate) || 0,
        usageCount: Number(item.usage_count) || 0,
        color: chartColors[idx % chartColors.length],
      }))
      .sort((a, b) => b.value - a.value);

    const topItems = sorted.slice(0, 5).map((item, idx) => ({
      ...item,
      aiLabel: idx === 0 ? `${item.label} - phổ biến với khách tương tự` : item.label,
    }));
    const others = sorted.slice(5);
    if (others.length > 0) {
      topItems.push({
        label: "Others",
        value: Number(others.reduce((sum, item) => sum + item.value, 0).toFixed(1)),
        usageCount: others.reduce((sum, item) => sum + item.usageCount, 0),
        color: "#cbd5e1",
        aiLabel: "Others",
      });
    }

    return topItems;
  }, [chartStats]);
  const addonUsageSummary = useMemo(() => {
    const source = Array.isArray(chartStats.addon_usage) ? chartStats.addon_usage : [];
    const totalUsage = source.reduce((sum, item) => sum + (Number(item.usage_count) || 0), 0);
    const avgRate =
      source.length > 0
        ? source.reduce((sum, item) => sum + (Number(item.usage_rate) || 0), 0) / source.length
        : 0;
    const topItem = source.length > 0 ? source[0] : null;
    return {
      totalUsage,
      avgRate,
      topAddon: topItem?.addon || "--",
      topRate: Number(topItem?.usage_rate) || 0,
      topCount: Number(topItem?.usage_count) || 0,
    };
  }, [chartStats]);

  const cancellationChartData = useMemo(() => {
    const source = Array.isArray(chartStats.cancellations_over_time)
      ? chartStats.cancellations_over_time
      : [];
    return source.map((item, idx) => ({
      label: `${item.period || "--"} (${Number(item.cancelled_count) || 0}/${Number(item.total_bookings) || 0})`,
      value: Number(item.cancel_rate) || 0,
      color: chartColors[idx % chartColors.length],
    }));
  }, [chartStats]);

  const revenueSummary = useMemo(() => {
    if (revenueTimeChartData.length === 0) {
      return {
        total: 0,
        avg: 0,
        bestPeriod: "--",
        bestValue: 0,
        growthPercent: 0,
        hasGrowthBase: false,
      };
    }
    const total = revenueTimeChartData.reduce((sum, d) => sum + (Number(d.value) || 0), 0);
    const avg = total / revenueTimeChartData.length;
    const best = revenueTimeChartData.reduce(
      (acc, d) => ((Number(d.value) || 0) > (Number(acc.value) || 0) ? d : acc),
      revenueTimeChartData[0]
    );
    const current = Number(revenueTimeChartData[revenueTimeChartData.length - 1]?.value) || 0;
    const previous =
      revenueTimeChartData.length > 1
        ? Number(revenueTimeChartData[revenueTimeChartData.length - 2]?.value) || 0
        : 0;
    const hasGrowthBase = previous > 0;
    const growthPercent = hasGrowthBase ? ((current - previous) / previous) * 100 : 0;
    return {
      total,
      avg,
      bestPeriod: best?.label || "--",
      bestValue: Number(best?.value) || 0,
      growthPercent,
      hasGrowthBase,
    };
  }, [revenueTimeChartData]);
  const revenueTimelineData = useMemo(
    () =>
      (revenueTimeChartData || []).map((item) => ({
        label: item.label || "--",
        value: Number(item.value) || 0,
      })),
    [revenueTimeChartData]
  );
  const revenueLineYearKey = String(revenueLineYear);
  const revenueMonthlyYearKey = String(revenueMonthlyYear);
  const revenueComboYearKey = String(revenueComboYear);
  const revenueLineYearStats = revenueYearCache[revenueLineYearKey] || null;
  const revenueMonthlyYearStats = revenueYearCache[revenueMonthlyYearKey] || null;
  const revenueComboYearStats = revenueYearCache[revenueComboYearKey] || null;
  const revenueLineLoading = Boolean(revenueYearLoading[revenueLineYearKey]);
  const revenueMonthlyLoading = Boolean(revenueYearLoading[revenueMonthlyYearKey]);
  const revenueComboLoading = Boolean(revenueYearLoading[revenueComboYearKey]);
  const revenueLineError = revenueYearError[revenueLineYearKey];
  const revenueMonthlyError = revenueYearError[revenueMonthlyYearKey];
  const revenueComboError = revenueYearError[revenueComboYearKey];
  const normalizeRevenueDaily = (statsObj, fallbackTag) => {
    const source = Array.isArray(statsObj?.revenue_daily) ? statsObj.revenue_daily : [];
    const rows = source
      .map((item) => {
        const period = String(item?.period || "");
        const dt = parseDate(period);
        const label = dt
          ? `${String(dt.getDate()).padStart(2, "0")}/${String(dt.getMonth() + 1).padStart(2, "0")}`
          : period || "--";
        return {
          label,
          value: Number(item?.revenue) || 0,
          dateKey: period || "--",
        };
      })
      .filter((item) => item.dateKey !== "--");
    if (rows.length > 0) return rows;
    return revenueTimelineData.map((item, idx) => ({
      label: item.label,
      value: item.value,
      dateKey: `${fallbackTag}-${idx}`,
    }));
  };
  const revenueLineDailyTimelineData = useMemo(
    () => normalizeRevenueDaily(revenueLineYearStats, "fallback-line"),
    [revenueLineYearStats, revenueTimelineData]
  );
  const revenueComboDailyTimelineData = useMemo(
    () => normalizeRevenueDaily(revenueComboYearStats, "fallback-combo"),
    [revenueComboYearStats, revenueTimelineData]
  );
  const revenueLast30DaysData = useMemo(
    () => revenueLineDailyTimelineData.slice(-Math.max(1, Number(revenueLineDays) || 1)),
    [revenueLineDailyTimelineData, revenueLineDays]
  );
  const revenueByMonthData = useMemo(() => {
    const source = Array.isArray(revenueMonthlyYearStats?.revenue_over_time)
      ? revenueMonthlyYearStats.revenue_over_time
      : [];
    return source
      .map((item) => ({
        label: item?.period || "--",
        value: Number(item?.revenue) || 0,
      }))
      .slice(-Math.max(1, Number(revenueMonthlyWindow) || 1))
      .map((item, idx) => ({
        label: item.label,
        value: item.value,
        color: chartColors[idx % chartColors.length],
      }));
  }, [revenueMonthlyYearStats, revenueMonthlyWindow]);
  const revenueComboBaseData = useMemo(
    () => revenueComboDailyTimelineData.slice(-Math.max(1, Number(revenueComboDays) || 1)),
    [revenueComboDailyTimelineData, revenueComboDays]
  );
  const revenueComboData = useMemo(() => {
    const windowSize = Math.max(2, Number(revenueComboTrendWindow) || 7);
    return revenueComboBaseData.map((item, idx) => {
      const from = Math.max(0, idx - (windowSize - 1));
      const slice = revenueComboBaseData.slice(from, idx + 1);
      const trend = slice.reduce((sum, x) => sum + (Number(x.value) || 0), 0) / (slice.length || 1);
      return {
        label: item.label,
        revenue: Number(item.value) || 0,
        trend,
      };
    });
  }, [revenueComboBaseData, revenueComboTrendWindow]);
  const cancellationTrendData = useMemo(() => {
    const source = Array.isArray(chartStats.cancellations_over_time) ? chartStats.cancellations_over_time : [];
    return source.map((item, idx) => ({
      label: item.period || `Mốc ${idx + 1}`,
      value: (Number(item.cancel_rate) || 0) <= 1 ? (Number(item.cancel_rate) || 0) * 100 : Number(item.cancel_rate) || 0,
      color: chartColors[idx % chartColors.length],
    }));
  }, [chartStats]);
  const bookingTrendDisplayData = useMemo(() => {
    const n = Math.max(1, Number(bookingTrendPoints) || 1);
    return bookingTrendByPeriodData.slice(-n);
  }, [bookingTrendByPeriodData, bookingTrendPoints]);
  const bookingByRoomTypeDisplayData = useMemo(() => {
    const n = Math.max(1, Number(bookingRoomTypeTopN) || 1);
    return bookingByRoomTypeData.slice(0, n);
  }, [bookingByRoomTypeData, bookingRoomTypeTopN]);
  const bookingDensityDisplayData = useMemo(() => {
    const n = Math.max(1, Number(bookingDensityPoints) || 1);
    return bookingCountChartData.slice(-n);
  }, [bookingCountChartData, bookingDensityPoints]);
  const cancellationTrendDisplayData = useMemo(() => {
    const n = Math.max(1, Number(cancellationTrendPoints) || 1);
    return cancellationTrendData.slice(-n);
  }, [cancellationTrendData, cancellationTrendPoints]);
  const cancellationTopDisplayData = useMemo(() => {
    const n = Math.max(1, Number(cancellationTopN) || 1);
    return cancellationChartData.slice(0, n);
  }, [cancellationChartData, cancellationTopN]);
  const statsChartHeight = statsGrain === "week" ? 280 : 180;
  useEffect(() => {
    if (!["month", "quarter", "total"].includes(statsGrain)) {
      setStatsGrain("month");
    }
  }, [statsGrain]);

  const handleCreateUser = async (e) => {
    e.preventDefault();
    const payload = {
      email: userForm.email,
      full_name: userForm.full_name || userForm.email?.split("@")[0],
      phone: userForm.phone,
      role: userForm.role,
      password: userForm.password || "12345678",
    };
    const res = await createUserProfile(payload);
    if (res.success) {
      await fetchUsers({ force: true });
      setUserForm({ email: "", full_name: "", phone: "", role: "customer", password: "" });
      alert("Đã tạo user mới");
    } else {
      alert(res.error?.message || res.error?.detail || "Tạo user thất bại");
    }
  };


  return (
    <div className="admin-page">
      <Navbar />
      <main style={{ maxWidth: "100%", margin: "0 auto", padding: "24px 16px" }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 16 }}>
          Bảng điều khiển quản trị
        </h1>

        <div style={{ display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
          {VIEW_MODES.map((mode) => (
            <button
              key={mode}
              onClick={() => setViewMode(mode)}
              style={{
                padding: "8px 12px",
                borderRadius: 8,
                border: "1px solid #e5e7eb",
                background: viewMode === mode ? "#111827" : "#fff",
                color: viewMode === mode ? "#fff" : "#111",
                cursor: "pointer",
                fontWeight: 600,
              }}
            >
              {mode}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
          {(viewMode === "Chỉnh sửa" ? EDIT_TABS : STATS_TABS).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              style={{
                padding: "8px 12px",
                borderRadius: 8,
                border: "1px solid #e5e7eb",
                background: tab === t ? "#2563eb" : "#fff",
                color: tab === t ? "#fff" : "#111",
                cursor: "pointer",
              }}
            >
              {t}
            </button>
          ))}
        </div>

        {viewMode === "Thống kê" && (
          <section
            style={{
              border: "1px solid #e5e7eb",
              borderRadius: 12,
              padding: 16,
              background: "#fff",
              boxShadow: "0 10px 30px rgba(0,0,0,0.04)",
              marginBottom: 16,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
              <h3 style={{ margin: 0 }}>Thống kê quản trị</h3>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <select
                  value={statsYear}
                  onChange={(e) => setStatsYear(Number(e.target.value))}
                  style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #e5e7eb" }}
                >
                  {availableStatsYears.map((y) => (
                    <option key={y} value={y}>
                      Năm {y}
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => fetchChartStats(statsGrain, statsYear, true)}
                  style={{
                    padding: "8px 12px",
                    borderRadius: 8,
                    border: "1px solid #e5e7eb",
                    background: "#fff",
                    cursor: "pointer",
                  }}
                >
                  Tải lại
                </button>
              </div>
            </div>
            <div style={{ fontSize: 12, color: "#6b7280", marginTop: 6 }}>
              Bộ lọc thời gian trên áp dụng cho dữ liệu thống kê của toàn bộ các biểu đồ trong tab này.
            </div>
            {chartStatsLoading && <p>Đang tải dữ liệu biểu đồ...</p>}
            {chartStatsError && (
              <p style={{ color: "red" }}>
                {chartStatsError.message || chartStatsError.detail || String(chartStatsError)}
              </p>
            )}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: 10,
                marginBottom: 12,
              }}
            >
              <MetricCard
                label="Doanh thu tích lũy"
                value={formatRoomPrice(revenueSummary.total, "USD")}
                hint={`TB ${formatRoomPrice(revenueSummary.avg, "USD")} / kỳ`}
                tone="success"
              />
              <MetricCard
                label="Kỳ doanh thu cao nhất"
                value={revenueSummary.bestPeriod}
                hint={formatRoomPrice(revenueSummary.bestValue, "USD")}
                tone="info"
              />
              <MetricCard
                label="Tăng trưởng kỳ gần nhất"
                value={
                  revenueSummary.hasGrowthBase
                    ? `${revenueSummary.growthPercent >= 0 ? "+" : ""}${revenueSummary.growthPercent.toFixed(1)}%`
                    : "--"
                }
                hint={revenueSummary.hasGrowthBase ? "So với kỳ liền trước" : "Cần tối thiểu 2 kỳ dữ liệu"}
                tone={revenueSummary.growthPercent >= 0 ? "success" : "warning"}
              />
              <MetricCard
                label="Công suất phòng hiện tại"
                value={`${occupancyRate}%`}
                hint={`${occupancyData.find((x) => x.label === "Đang có khách")?.value || 0}/${roomItems.length || 0} phòng có khách`}
                tone={occupancyRate >= 70 ? "success" : occupancyRate >= 50 ? "info" : "warning"}
              />
            </div>
            {tab === "Doanh thu theo thời gian" && (
              <div style={{ display: "grid", gap: 12 }}>
                <div style={{ width: "100%" }}>
                  <ChartCard
                    title="Doanh thu 30 ngày gần nhất"
                    subtitle="Biểu đồ line lớn thể hiện doanh thu theo từng ngày"
                  >
                  <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginBottom: 8 }}>
                    <select
                      value={revenueLineYear}
                      onChange={(e) => setRevenueLineYear(Number(e.target.value))}
                      style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid #e5e7eb" }}
                    >
                      {availableStatsYears.map((y) => (
                        <option key={`revenue-line-year-${y}`} value={y}>
                          Năm {y}
                        </option>
                      ))}
                    </select>
                    <select
                      value={revenueLineDays}
                      onChange={(e) => setRevenueLineDays(Number(e.target.value))}
                      style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid #e5e7eb" }}
                    >
                      <option value={7}>7 ngày</option>
                      <option value={30}>30 ngày</option>
                      <option value={60}>60 ngày</option>
                      <option value={90}>90 ngày</option>
                    </select>
                  </div>
                    {revenueLineError && (
                      <p style={{ margin: "0 0 8px", color: "red" }}>
                        {revenueLineError?.message || revenueLineError?.detail || String(revenueLineError)}
                      </p>
                    )}
                    {revenueLineLoading ? (
                      <p style={{ margin: 0, color: "#6b7280" }}>Đang tải dữ liệu năm {revenueLineYear}...</p>
                    ) : revenueLast30DaysData.length > 0 ? (
                      <Revenue30DaysRecharts data={revenueLast30DaysData} height={380} />
                    ) : (
                      <p style={{ margin: 0, color: "#6b7280" }}>Chưa có dữ liệu</p>
                    )}
                  </ChartCard>
                </div>
                <ChartCard
                  title="Doanh thu theo tháng"
                  subtitle="Biểu đồ cột lớn theo tháng"
                >
                  <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginBottom: 8 }}>
                    <select
                      value={revenueMonthlyYear}
                      onChange={(e) => setRevenueMonthlyYear(Number(e.target.value))}
                      style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid #e5e7eb" }}
                    >
                      {availableStatsYears.map((y) => (
                        <option key={`revenue-month-year-${y}`} value={y}>
                          Năm {y}
                        </option>
                      ))}
                    </select>
                    <select
                      value={revenueMonthlyWindow}
                      onChange={(e) => setRevenueMonthlyWindow(Number(e.target.value))}
                      style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid #e5e7eb" }}
                    >
                      <option value={6}>6 tháng</option>
                      <option value={12}>12 tháng</option>
                      <option value={24}>24 tháng</option>
                    </select>
                  </div>
                  {revenueMonthlyError && (
                    <p style={{ margin: "0 0 8px", color: "red" }}>
                      {revenueMonthlyError?.message || revenueMonthlyError?.detail || String(revenueMonthlyError)}
                    </p>
                  )}
                  {revenueMonthlyLoading ? (
                    <p style={{ margin: 0, color: "#6b7280" }}>Đang tải dữ liệu năm {revenueMonthlyYear}...</p>
                  ) : revenueByMonthData.length > 0 ? (
                    <RevenueByMonthRecharts data={revenueByMonthData} height={380} />
                  ) : (
                    <p style={{ margin: 0, color: "#6b7280" }}>Chưa có dữ liệu</p>
                  )}
                </ChartCard>
                <ChartCard
                  title="Combo chart: xu hướng và doanh thu"
                  subtitle="Cột thể hiện doanh thu, đường thể hiện xu hướng trung bình trượt"
                >
                  <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginBottom: 8 }}>
                    <select
                      value={revenueComboYear}
                      onChange={(e) => setRevenueComboYear(Number(e.target.value))}
                      style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid #e5e7eb" }}
                    >
                      {availableStatsYears.map((y) => (
                        <option key={`revenue-combo-year-${y}`} value={y}>
                          Năm {y}
                        </option>
                      ))}
                    </select>
                    <select
                      value={revenueComboDays}
                      onChange={(e) => setRevenueComboDays(Number(e.target.value))}
                      style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid #e5e7eb" }}
                    >
                      <option value={30}>30 ngày</option>
                      <option value={60}>60 ngày</option>
                      <option value={90}>90 ngày</option>
                    </select>
                    <select
                      value={revenueComboTrendWindow}
                      onChange={(e) => setRevenueComboTrendWindow(Number(e.target.value))}
                      style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid #e5e7eb" }}
                    >
                      <option value={3}>Trend MA3</option>
                      <option value={7}>Trend MA7</option>
                      <option value={14}>Trend MA14</option>
                    </select>
                  </div>
                  <div style={{ fontSize: 12, color: "#6b7280", marginBottom: 8 }}>
                    MA (Moving Average) = trung bình trượt, dùng để làm mượt biến động ngắn hạn.
                  </div>
                  {revenueComboError && (
                    <p style={{ margin: "0 0 8px", color: "red" }}>
                      {revenueComboError?.message || revenueComboError?.detail || String(revenueComboError)}
                    </p>
                  )}
                  {revenueComboLoading ? (
                    <p style={{ margin: 0, color: "#6b7280" }}>Đang tải dữ liệu năm {revenueComboYear}...</p>
                  ) : revenueComboData.length > 0 ? (
                    <RevenueComboChart
                      data={revenueComboData}
                      height={380}
                      barFormatter={(v) => Math.round(v).toString()}
                      lineFormatter={(v) => formatRoomPrice(v, "USD")}
                      trendLabel={`Xu hướng (MA${revenueComboTrendWindow})`}
                    />
                  ) : (
                    <p style={{ margin: 0, color: "#6b7280" }}>Chưa có dữ liệu</p>
                  )}
                </ChartCard>
              </div>
            )}
            {tab === "Số lượng đặt phòng" && (
              <div style={{ display: "grid", gap: 12 }}>
                <ChartCard
                  title="Xu hướng tổng số lượng đặt phòng"
                  subtitle="Mỗi điểm là tổng booking trong một mốc thời gian"
                >
                  <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 8 }}>
                    <select
                      value={bookingTrendPoints}
                      onChange={(e) => setBookingTrendPoints(Number(e.target.value))}
                      style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid #e5e7eb" }}
                    >
                      <option value={6}>6 mốc gần nhất</option>
                      <option value={12}>12 mốc gần nhất</option>
                      <option value={24}>24 mốc gần nhất</option>
                    </select>
                  </div>
                  {bookingTrendDisplayData.length > 0 ? (
                    <StatsLineRecharts
                      data={bookingTrendDisplayData}
                      height={360}
                      valueFormatter={(v) => `${Math.round(v)} lượt`}
                      tooltipLabel="Lượt đặt"
                      axisFormatter={(v) => `${Math.round(v)}`}
                    />
                  ) : (
                    <p style={{ margin: 0, color: "#6b7280" }}>Chưa có dữ liệu</p>
                  )}
                </ChartCard>
                <ChartCard
                  title="Phân bổ booking theo loại phòng"
                  subtitle="Giúp nhận diện loại phòng phổ biến"
                >
                  <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 8 }}>
                    <select
                      value={bookingRoomTypeTopN}
                      onChange={(e) => setBookingRoomTypeTopN(Number(e.target.value))}
                      style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid #e5e7eb" }}
                    >
                      <option value={5}>Top 5</option>
                      <option value={8}>Top 8</option>
                      <option value={12}>Top 12</option>
                    </select>
                  </div>
                  {bookingByRoomTypeDisplayData.length > 0 ? (
                    <StatsHorizontalBarRecharts
                      data={bookingByRoomTypeDisplayData}
                      height={360}
                      valueFormatter={(v) => `${Math.round(v)} lượt`}
                      tooltipLabel="Lượt đặt"
                      axisFormatter={(v) => `${Math.round(v)}`}
                    />
                  ) : (
                    <p style={{ margin: 0, color: "#6b7280" }}>Chưa có dữ liệu</p>
                  )}
                </ChartCard>
                <ChartCard
                  title="Mật độ booking theo kỳ và loại phòng"
                  subtitle="Bóc tách booking theo từng kỳ để thấy sự dịch chuyển nhu cầu"
                >
                  <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 8 }}>
                    <select
                      value={bookingDensityPoints}
                      onChange={(e) => setBookingDensityPoints(Number(e.target.value))}
                      style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid #e5e7eb" }}
                    >
                      <option value={12}>12 mốc</option>
                      <option value={16}>16 mốc</option>
                      <option value={24}>24 mốc</option>
                    </select>
                  </div>
                  {bookingDensityDisplayData.length > 0 ? (
                    <StatsBarRecharts
                      data={bookingDensityDisplayData}
                      height={Math.max(statsChartHeight + 160, 360)}
                      valueFormatter={(v) => `${Math.round(v)} lượt`}
                      tooltipLabel="Lượt đặt"
                      axisFormatter={(v) => `${Math.round(v)}`}
                    />
                  ) : (
                    <p style={{ margin: 0, color: "#6b7280" }}>Chưa có dữ liệu</p>
                  )}
                </ChartCard>
                <ChartCard
                  title="Tỷ lệ hủy theo thời gian"
                  subtitle="Theo dõi tín hiệu bất thường để chủ động xử lý chính sách đặt phòng"
                >
                  <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginBottom: 8 }}>
                    <select
                      value={cancellationTrendPoints}
                      onChange={(e) => setCancellationTrendPoints(Number(e.target.value))}
                      style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid #e5e7eb" }}
                    >
                      <option value={6}>6 mốc trend</option>
                      <option value={12}>12 mốc trend</option>
                      <option value={24}>24 mốc trend</option>
                    </select>
                    <select
                      value={cancellationTopN}
                      onChange={(e) => setCancellationTopN(Number(e.target.value))}
                      style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid #e5e7eb" }}
                    >
                      <option value={5}>Top 5 tỉ lệ hủy</option>
                      <option value={8}>Top 8 tỉ lệ hủy</option>
                      <option value={12}>Top 12 tỉ lệ hủy</option>
                    </select>
                  </div>
                  {cancellationTrendDisplayData.length > 0 ? (
                    <StatsLineRecharts
                      data={cancellationTrendDisplayData}
                      height={320}
                      valueFormatter={(v) => `${Number(v).toFixed(1)}%`}
                      tooltipLabel="Tỷ lệ hủy"
                      axisFormatter={(v) => `${Number(v).toFixed(1)}%`}
                    />
                  ) : (
                    <p style={{ margin: 0, color: "#6b7280" }}>Chưa có dữ liệu</p>
                  )}
                  {cancellationTopDisplayData.length > 0 && (
                    <div style={{ marginTop: 8 }}>
                      <StatsHorizontalBarRecharts
                        data={cancellationTopDisplayData}
                        height={320}
                        valueFormatter={(v) => `${Number(v).toFixed(1)}%`}
                        tooltipLabel="Tỷ lệ hủy"
                        axisFormatter={(v) => `${Number(v).toFixed(1)}%`}
                      />
                    </div>
                  )}
                </ChartCard>
              </div>
            )}
            {tab === "Tỷ lệ dùng dịch vụ bổ sung" && (
              <div style={{ display: "grid", gap: 12 }}>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                    gap: 10,
                  }}
                >
                  <div style={{ border: "1px solid #e5e7eb", borderRadius: 10, padding: 10, background: "#f8fafc" }}>
                    <div style={{ fontSize: 12, color: "#6b7280" }}>Tổng lượt dùng dịch vụ</div>
                    <div style={{ fontSize: 20, fontWeight: 700 }}>{addonUsageSummary.totalUsage}</div>
                  </div>
                  <div style={{ border: "1px solid #e5e7eb", borderRadius: 10, padding: 10, background: "#f8fafc" }}>
                    <div style={{ fontSize: 12, color: "#6b7280" }}>Tỷ lệ dùng trung bình</div>
                    <div style={{ fontSize: 20, fontWeight: 700 }}>{addonUsageSummary.avgRate.toFixed(1)}%</div>
                  </div>
                  <div style={{ border: "1px solid #e5e7eb", borderRadius: 10, padding: 10, background: "#f8fafc" }}>
                    <div style={{ fontSize: 12, color: "#6b7280" }}>Dịch vụ dùng nhiều nhất</div>
                    <div style={{ fontSize: 16, fontWeight: 700 }}>{addonUsageSummary.topAddon}</div>
                    <div style={{ fontSize: 12, color: "#4b5563" }}>
                      {addonUsageSummary.topCount} lượt · {addonUsageSummary.topRate.toFixed(1)}%
                    </div>
                  </div>
                </div>
                <ChartCard
                  title="Phân bố dịch vụ bổ sung"
                  subtitle="Giúp staff nhìn nhanh dịch vụ nào đang chiếm tỷ trọng cao nhất"
                >
                  <AddonUsagePieRecharts data={addonUsagePieData} height={340} />
                </ChartCard>
              </div>
            )}
          </section>
        )}

        {tab === "Tổng quan" && (
          <section
            style={{
              border: "1px solid #e5e7eb",
              borderRadius: 12,
              padding: 16,
              background: "#f8fafc",
              boxShadow: "0 10px 30px rgba(0,0,0,0.04)",
              marginBottom: 16,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0 }}>Tổng quan nhanh</h3>
              <MonthRangeSelect
                startValue={monthRange.start}
                endValue={monthRange.end}
                onChange={setMonthRange}
              />
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                gap: 12,
                marginTop: 12,
              }}
            >
              <ChartCard title="Đặt phòng theo trạng thái" subtitle="Chờ xác nhận / Đã xác nhận / Đã hủy / Hoàn tất">
                <DonutChart data={bookingStatusSummaryData} />
              </ChartCard>
              <ChartCard title="Doanh thu tháng này" subtitle="Đường doanh thu theo từng ngày trong tháng hiện tại">
                {currentMonthRevenueData.length > 0 ? (
                  <RevenueMonthlyHeroChart
                    data={currentMonthRevenueData}
                    valueFormatter={(v) => `${Math.round(v)}`}
                  />
                ) : (
                  <p style={{ margin: 0, color: "#6b7280" }}>Chưa có dữ liệu</p>
                )}
              </ChartCard>
              <ChartCard title="Trạng thái phòng" subtitle="Trống / Đã đặt / Bảo trì / Đang dọn dẹp">
                {roomStatusData.length > 0 ? (
                  <BarChart data={roomStatusData} />
                ) : (
                  <p style={{ margin: 0, color: "#6b7280" }}>Chưa có dữ liệu</p>
                )}
              </ChartCard>
              <ChartCard title="Top tiện ích" subtitle="Tiện ích được chọn nhiều nhất">
                {amenityTopData.length > 0 ? (
                  <HorizontalBarChart data={amenityTopData} />
                ) : (
                  <p style={{ margin: 0, color: "#6b7280" }}>Chưa có dữ liệu</p>
                )}
              </ChartCard>
            </div>
          </section>
        )}

        {/* Report summary charts */}
        {tab === "Báo cáo" && (
          <section
            style={{
              border: "1px solid #e5e7eb",
              borderRadius: 12,
              padding: 16,
              background: "#fff",
              boxShadow: "0 10px 30px rgba(0,0,0,0.04)",
              marginBottom: 16,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
              <h3 style={{ margin: 0 }}>Tổng hợp biểu đồ</h3>
              <MonthRangeSelect
                startValue={monthRange.start}
                endValue={monthRange.end}
                onChange={setMonthRange}
              />
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                gap: 12,
                marginTop: 12,
              }}
            >
              <ChartCard
                title="Đặt phòng theo trạng thái"
                subtitle="Chờ xác nhận / Đã xác nhận / Đã hủy / Hoàn tất"
              >
                <DonutChart data={bookingStatusSummaryData} />
              </ChartCard>
              <ChartCard title="Đặt phòng theo thời gian">
                {monthlyBookingCountData.length > 0 ? (
                  <LineChart data={monthlyBookingCountData} />
                ) : (
                  <p style={{ margin: 0, color: "#6b7280" }}>Chưa có dữ liệu</p>
                )}
              </ChartCard>
              <ChartCard title="Hủy phòng theo thời gian">
                {monthlyCancelledData.length > 0 ? (
                  <LineChart data={monthlyCancelledData} />
                ) : (
                  <p style={{ margin: 0, color: "#6b7280" }}>Chưa có dữ liệu</p>
                )}
              </ChartCard>
              <ChartCard title="Công suất phòng" subtitle={`${occupancyRate}% đang được sử dụng`}>
                {occupancyData.length > 0 ? (
                  <StackedBar data={occupancyData} />
                ) : (
                  <p style={{ margin: 0, color: "#6b7280" }}>Chưa có dữ liệu</p>
                )}
              </ChartCard>
              <ChartCard title="Top doanh thu phòng">
                {roomRevenueTopData.length > 0 ? (
                  <BarChart data={roomRevenueTopData} />
                ) : (
                  <p style={{ margin: 0, color: "#6b7280" }}>Chưa có dữ liệu</p>
                )}
              </ChartCard>
              <ChartCard title="Top lượt đặt phòng">
                {roomBookingTopData.length > 0 ? (
                  <BarChart data={roomBookingTopData} />
                ) : (
                  <p style={{ margin: 0, color: "#6b7280" }}>Chưa có dữ liệu</p>
                )}
              </ChartCard>
              <ChartCard title="Top số khách theo phòng">
                {roomGuestTopData.length > 0 ? (
                  <BarChart data={roomGuestTopData} />
                ) : (
                  <p style={{ margin: 0, color: "#6b7280" }}>Chưa có dữ liệu</p>
                )}
              </ChartCard>
              <ChartCard title="Tần suất chọn tiện ích">
                {amenityTopData.length > 0 ? (
                  <HorizontalBarChart data={amenityTopData} />
                ) : (
                  <p style={{ margin: 0, color: "#6b7280" }}>Chưa có dữ liệu</p>
                )}
              </ChartCard>
              <ChartCard title="Top khách theo doanh thu">
                {customerRevenueTopData.length > 0 ? (
                  <BarChart data={customerRevenueTopData} />
                ) : (
                  <p style={{ margin: 0, color: "#6b7280" }}>Chưa có dữ liệu</p>
                )}
              </ChartCard>
              <ChartCard title="Phân bổ người dùng theo vai trò">
                {userRoleData.length > 0 ? (
                  <StackedBar data={userRoleData} />
                ) : (
                  <p style={{ margin: 0, color: "#6b7280" }}>Chưa có dữ liệu</p>
                )}
              </ChartCard>
            </div>
          </section>
        )}

        {/* Room stats */}
        {tab === "Báo cáo" && (
          <section
            style={{
              border: "1px solid #e5e7eb",
              borderRadius: 12,
              padding: 16,
              background: "#fff",
              boxShadow: "0 10px 30px rgba(0,0,0,0.04)",
              marginBottom: 16,
            }}
          >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h3 style={{ margin: 0 }}>Thống kê phòng (doanh thu / lượt đặt)</h3>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <select
                value={roomStatsFilter}
                onChange={(e) => setRoomStatsFilter(e.target.value)}
                style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #e5e7eb" }}
              >
                <option value="all">Tất cả</option>
                <option value="topRevenue">Doanh thu cao nhất</option>
                <option value="topBooking">Lượt đặt cao nhất</option>
              </select>
              <button
                onClick={() => fetchRoomStats({ force: true })}
                style={{
                  padding: "8px 12px",
                  borderRadius: 8,
                  border: "1px solid #e5e7eb",
                  background: "#fff",
                  cursor: "pointer",
                }}
              >
                Tải lại
              </button>
            </div>
          </div>
          {roomStatsLoading && <p>Đang tải thống kê phòng...</p>}
          {roomStatsError && (
            <p style={{ color: "red" }}>
              {roomStatsError.message || roomStatsError.detail || String(roomStatsError)}
            </p>
          )}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
              gap: 10,
              marginTop: 8,
            }}
          >
            {filteredRoomStats.map((r) => (
              <div
                key={r.room_id}
                style={{
                  border: "1px solid #e5e7eb",
                  borderRadius: 10,
                  padding: 12,
                  display: "grid",
                  gap: 6,
                }}
              >
                <div style={{ fontWeight: 700 }}>
                  Phòng {r.room_number || r.room_id} · {r.status}
                </div>
                <div style={{ color: "#4b5563", fontSize: 13 }}>
                  Loại: {r.room_type_name || "--"} · KS: {r.hotel_name || "--"}
                </div>
                <div style={{ display: "flex", gap: 12, flexWrap: "wrap", fontSize: 13 }}>
                  <span>Lượt đặt: <strong>{r.booking_count}</strong></span>
                  <span>Khách: <strong>{r.total_guests ?? 0}</strong></span>
                    <span>
                      Doanh thu: <strong>{formatRoomPrice(r.total_revenue || 0, "USD")}</strong>
                    </span>
                </div>
              </div>
            ))}
            {filteredRoomStats.length === 0 && !roomStatsLoading && (
              <p>Chưa có dữ liệu đặt phòng cho phòng.</p>
            )}
          </div>
          </section>
        )}
        {/* Thong ke dich vu */}
        {tab === "Dịch vụ" && (
          <section
            style={{
              border: "1px solid #e5e7eb",
              borderRadius: 12,
              padding: 16,
              background: "#fff",
              boxShadow: "0 10px 30px rgba(0,0,0,0.04)",
              marginBottom: 16,
            }}
          >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h3 style={{ margin: 0 }}>Quản lý dịch vụ tiện ích</h3>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <select
                value={amenitySort}
                onChange={(e) => setAmenitySort(e.target.value)}
                style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #e5e7eb" }}
              >
                <option value="booking">Sắp xếp: Mức dùng giảm dần</option>
                <option value="name">Sắp xếp: Tên từ A đến Z</option>
              </select>
              <button
                onClick={() => Promise.all([fetchAmenityStats({ force: true }), fetchAddonCatalog({ force: true })])}
                style={{
                  padding: "8px 12px",
                  borderRadius: 8,
                  border: "1px solid #e5e7eb",
                  background: "#fff",
                  cursor: "pointer",
                }}
              >
                Tải lại
              </button>
            </div>
          </div>
          <div style={{ fontSize: 12, color: "#6b7280", marginTop: 6 }}>
            Danh sách được đồng nhất từ tiện ích phòng và add-on (tiện ích thêm) để khớp với form đặt phòng.
          </div>
          {(amenityStatsLoading || addonCatalogLoading) && <p>Đang tải danh mục dịch vụ...</p>}
          {(amenityStatsError || addonCatalogError) && (
            <p style={{ color: "red" }}>
              {(addonCatalogError || amenityStatsError)?.message ||
                (addonCatalogError || amenityStatsError)?.detail ||
                String(addonCatalogError || amenityStatsError)}
            </p>
          )}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
              gap: 10,
              marginTop: 8,
            }}
          >
            {unifiedServiceRows.map((a, idx) => (
              <div
                key={`${a.key || a.name || idx}-${idx}`}
                style={{
                  border: "1px solid #e5e7eb",
                  borderRadius: 10,
                  padding: 12,
                  display: "grid",
                  gap: 6,
                }}
              >
                <div style={{ fontWeight: 700 }}>
                  {translateAmenityLabel(a.name || "(không có tên)")}
                </div>
                <div style={{ color: "#4b5563", fontSize: 13 }}>Nhóm dịch vụ: {formatAmenityTypeVi(a.type)}</div>
                <div style={{ fontSize: 13 }}>
                  Nguồn:
                  <strong>
                    {" "}
                    {a.fromAmenity && a.fromAddon
                      ? "Tiện ích + Add-on"
                      : a.fromAddon
                      ? "Add-on"
                      : "Tiện ích"}
                  </strong>
                </div>
                <div style={{ fontSize: 13 }}>
                  Giá: <strong>{a.price === null ? "--" : formatRoomPrice(a.price, a.currency || "VND")}</strong>
                </div>
                <div style={{ fontSize: 13 }}>Mức dùng: <strong>{a.booking_count}</strong></div>
                <div style={{ fontSize: 13 }}>
                  Trạng thái: <strong>{a.isActive === false ? "Đang tắt" : "Đang bật"}</strong>
                </div>
              </div>
            ))}
            {unifiedServiceRows.length === 0 && !amenityStatsLoading && !addonCatalogLoading && (
              <p>Chưa có dữ liệu.</p>
            )}
          </div>
          </section>
        )}
        {/* Customer booking stats */}
        {tab === "Báo cáo" && (
          <section
            style={{
              border: "1px solid #e5e7eb",
              borderRadius: 12,
              padding: 16,
              background: "#fff",
              boxShadow: "0 10px 30px rgba(0,0,0,0.04)",
              marginBottom: 16,
            }}
          >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h3 style={{ margin: 0 }}>Thống kê khách hàng</h3>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <select
                value={customerSort}
                onChange={(e) => setCustomerSort(e.target.value)}
                style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #e5e7eb" }}
              >
                <option value="booking">Sắp xếp: Lượt đặt giảm dần</option>
                <option value="revenue">Sắp xếp: Doanh thu giảm dần</option>
                <option value="name">Sắp xếp: Tên A-Z</option>
              </select>
              <button
                onClick={() => fetchCustomerStats({ force: true })}
                style={{
                  padding: "8px 12px",
                  borderRadius: 8,
                  border: "1px solid #e5e7eb",
                  background: "#fff",
                  cursor: "pointer",
                }}
              >
                Tải lại
              </button>
            </div>
          </div>
          {customerStatsLoading && <p>Đang tải thống kê khách hàng...</p>}
          {customerStatsError && (
            <p style={{ color: "red" }}>
              {customerStatsError.message || customerStatsError.detail || String(customerStatsError)}
            </p>
          )}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
              gap: 10,
              marginTop: 8,
            }}
          >
            {sortedCustomerStats.map((c, idx) => (
              <div
                key={`${c.user_id || c.guest_email || idx}-${idx}`}
                style={{
                  border: "1px solid #e5e7eb",
                  borderRadius: 10,
                  padding: 12,
                  display: "grid",
                  gap: 6,
                }}
              >
                <div style={{ fontWeight: 700 }}>
                  {c.guest_full_name || c.guest_email || `Người dùng ${c.user_id || ""}`}
                </div>
                <div style={{ color: "#4b5563", fontSize: 13 }}>
                  Email: {c.guest_email || "—"} · SĐT: {c.guest_phone || "—"}
                </div>
                <div style={{ fontSize: 13 }}>
                  Lượt đặt: <strong>{c.booking_count}</strong>
                </div>
                <div style={{ fontSize: 13 }}>
                  Doanh thu: <strong>{formatRoomPrice(c.total_revenue || 0, "VND")}</strong>
                </div>
              </div>
            ))}
            {sortedCustomerStats.length === 0 && !customerStatsLoading && (
              <p>Chưa có dữ liệu.</p>
            )}
          </div>
          </section>
        )}
        {/* Users & roles */}
        {tab === "Hệ thống & Users" && (
          <section
            style={{
              border: "1px solid #e5e7eb",
              borderRadius: 12,
              padding: 16,
              background: "#fff",
              boxShadow: "0 10px 30px rgba(0,0,0,0.04)",
              marginBottom: 16,
            }}
          >
            <div style={{ fontSize: 12, color: "#6b7280", marginBottom: 8 }}>
              Quản lý phân quyền theo vai trò (admin/staff/customer). Quyền chi tiết chưa cấu hình.
            </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
            <h3 style={{ margin: 0 }}>Người dùng &amp; phân quyền</h3>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <select
                value={userRoleFilter}
                onChange={(e) => setUserRoleFilter(e.target.value)}
                style={{ padding: 8, borderRadius: 8, border: "1px solid #e5e7eb" }}
              >
                <option value="all">Tất cả</option>
                <option value="customer">Khách hàng</option>
                <option value="staff">Nhân viên</option>
                <option value="admin">Quản trị</option>
              </select>
            <button
              onClick={() => fetchUsers({ force: true })}
              style={{
                padding: "8px 12px",
                borderRadius: 8,
                border: "1px solid #e5e7eb",
                background: "#fff",
                cursor: "pointer",
              }}
            >
                Tải lại
            </button>
          </div>
          </div>
          {usersLoading && <p>Đang tải người dùng...</p>}
          {userError && (
            <p style={{ color: "red" }}>
              {userError.message || userError.detail || String(userError)}
            </p>
          )}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 10, marginTop: 8 }}>
            {filteredUsers.map((u) => (
              <div
                key={u.id}
                style={{
                  border: "1px solid #e5e7eb",
                  borderRadius: 10,
                  padding: 12,
                  display: "grid",
                  gap: 6,
                }}
              >
                <div style={{ fontWeight: 700 }}>{u.full_name || u.username || u.email}</div>
                <div style={{ color: "#4b5563", fontSize: 13 }}>{u.email}</div>
                <div style={{ color: "#4b5563", fontSize: 13 }}>
                  SĐT: {u.phone || "—"}
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: 13 }}>Vai trò:</span>
                  <select
                    value={u.role || "customer"}
                    onChange={(e) => updateUserRole(u.id, e.target.value)}
                    style={{ padding: 6, borderRadius: 8, border: "1px solid #e5e7eb", flex: 1 }}
                  >
                    <option value="customer">Khách hàng</option>
                    <option value="staff">Nhân viên</option>
                    <option value="admin">Quản trị</option>
                  </select>
                </div>
                <button
                  onClick={() => deleteUser(u.id)}
                  style={{
                    padding: "6px 10px",
                    borderRadius: 8,
                    border: "1px solid #ef4444",
                    background: "#fff1f2",
                    color: "#b91c1c",
                    cursor: "pointer",
                  }}
                >
                  Xóa
                </button>
              </div>
            ))}
            {filteredUsers.length === 0 && !usersLoading && <p>Chưa có user.</p>}
          </div>

          <form
            onSubmit={handleCreateUser}
            style={{
              marginTop: 12,
              borderTop: "1px solid #e5e7eb",
              paddingTop: 12,
              display: "grid",
              gap: 8,
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            }}
          >
            <input
              placeholder="Email"
              value={userForm.email}
              onChange={(e) => setUserForm((f) => ({ ...f, email: e.target.value }))}
              required
              style={{ padding: 10, borderRadius: 8, border: "1px solid #e5e7eb" }}
            />
            <input
              placeholder="Họ và tên"
              value={userForm.full_name}
              onChange={(e) => setUserForm((f) => ({ ...f, full_name: e.target.value }))}
              style={{ padding: 10, borderRadius: 8, border: "1px solid #e5e7eb" }}
            />
            <input
              placeholder="Số điện thoại"
              value={userForm.phone}
              onChange={(e) => setUserForm((f) => ({ ...f, phone: e.target.value }))}
              style={{ padding: 10, borderRadius: 8, border: "1px solid #e5e7eb" }}
            />
            <select
              value={userForm.role}
              onChange={(e) => setUserForm((f) => ({ ...f, role: e.target.value }))}
              style={{ padding: 10, borderRadius: 8, border: "1px solid #e5e7eb" }}
            >
              <option value="customer">Khách hàng</option>
              <option value="staff">Nhân viên</option>
              <option value="admin">Quản trị</option>
            </select>
            <input
              placeholder="Mật khẩu (mặc định 12345678 nếu bỏ trống)"
              value={userForm.password}
              onChange={(e) => setUserForm((f) => ({ ...f, password: e.target.value }))}
              style={{ padding: 10, borderRadius: 8, border: "1px solid #e5e7eb" }}
            />
            <div>
              <button
                type="submit"
                style={{
                  padding: "10px 14px",
                  borderRadius: 8,
                  border: "1px solid #e5e7eb",
                  background: "#2563eb",
                  color: "#fff",
                  cursor: "pointer",
                  fontWeight: 600,
                  width: "100%",
                }}
              >
                Tạo người dùng
              </button>
            </div>
          </form>
          </section>
        )}

        {tab === "Phòng & Giá" && (
          <section style={{ marginBottom: 16 }}>
            <RoomPriceToolbar
              onAddRoomType={openAddRoomTypePanel}
              onAddRoom={openAddRoomPanel}
            />
            <div
              style={{
                marginTop: 12,
                marginBottom: 12,
                display: "grid",
                gap: 12,
                gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
              }}
            >
              <section
                style={{
                  border: "1px solid #e5e7eb",
                  borderRadius: 12,
                  padding: 12,
                  background: "#fff",
                  boxShadow: "0 10px 30px rgba(0,0,0,0.04)",
                }}
              >
                <h4 style={{ margin: 0 }}>{isEditing ? "Sửa loại phòng" : "Thêm loại phòng"}</h4>
                <form onSubmit={handleSubmit} style={{ display: "grid", gap: 8, marginTop: 10 }}>
                  <input
                    name="name"
                    placeholder="Tên loại phòng"
                    value={form.name}
                    onChange={handleChange}
                    required
                    style={{ padding: 10, borderRadius: 8, border: "1px solid #e5e7eb" }}
                  />
                  <input
                    name="base_price"
                    type="number"
                    placeholder="Giá cơ bản (VND)"
                    value={form.base_price}
                    onChange={handleChange}
                    required
                    style={{ padding: 10, borderRadius: 8, border: "1px solid #e5e7eb" }}
                  />
                  <input
                    name="currency"
                    placeholder="Tiền tệ"
                    value={form.currency}
                    onChange={handleChange}
                    style={{ padding: 10, borderRadius: 8, border: "1px solid #e5e7eb" }}
                  />
                  <button
                    type="submit"
                    disabled={saving}
                    style={{
                      padding: "10px 12px",
                      borderRadius: 8,
                      border: "none",
                      background: "#2563eb",
                      color: "#fff",
                      cursor: saving ? "not-allowed" : "pointer",
                      fontWeight: 600,
                    }}
                  >
                    {saving ? "Đang lưu..." : isEditing ? "Cập nhật loại phòng" : "Tạo loại phòng"}
                  </button>
                </form>
              </section>
              <section
                style={{
                  border: "1px solid #e5e7eb",
                  borderRadius: 12,
                  padding: 12,
                  background: "#fff",
                  boxShadow: "0 10px 30px rgba(0,0,0,0.04)",
                }}
              >
                <h4 style={{ margin: 0 }}>{selectedItemId ? "Sửa phòng" : "Thêm phòng"}</h4>
                <form onSubmit={submitItem} style={{ display: "grid", gap: 8, marginTop: 10 }}>
                  <input
                    name="room_number"
                    placeholder="Số phòng / mã phòng"
                    value={itemForm.room_number}
                    onChange={(e) => setItemForm((f) => ({ ...f, room_number: e.target.value }))}
                    required
                    style={{ padding: 10, borderRadius: 8, border: "1px solid #e5e7eb" }}
                  />
                  <select
                    name="room_type_id"
                    value={itemForm.room_type_id}
                    onChange={(e) => setItemForm((f) => ({ ...f, room_type_id: e.target.value }))}
                    required
                    style={{ padding: 10, borderRadius: 8, border: "1px solid #e5e7eb" }}
                  >
                    <option value="">Chọn loại phòng</option>
                    {rooms.map((rt) => (
                      <option key={rt.id || rt.room_type_id} value={rt.room_type_id || rt.id}>
                        {rt.name}
                      </option>
                    ))}
                  </select>
                  <select
                    name="status"
                    value={itemForm.status}
                    onChange={(e) => setItemForm((f) => ({ ...f, status: e.target.value }))}
                    style={{ padding: 10, borderRadius: 8, border: "1px solid #e5e7eb" }}
                  >
                    <option value="available">Trống</option>
                    <option value="occupied">Đang ở</option>
                    <option value="maintenance">Bảo trì</option>
                  </select>
                  <button
                    type="submit"
                    disabled={savingItem}
                    style={{
                      padding: "10px 12px",
                      borderRadius: 8,
                      border: "none",
                      background: "#16a34a",
                      color: "#fff",
                      cursor: savingItem ? "not-allowed" : "pointer",
                      fontWeight: 600,
                    }}
                  >
                    {savingItem ? "Đang lưu..." : selectedItemId ? "Cập nhật phòng" : "Tạo phòng"}
                  </button>
                </form>
              </section>
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "minmax(260px, 0.85fr) minmax(0, 1.4fr)",
                gap: 12,
                alignItems: "start",
              }}
            >
              <RoomTypeList
                roomTypes={roomTypeListData}
                selectedRoomTypeId={selectedRoomTypeFilterId}
                onSelectRoomType={(id) =>
                  setSelectedRoomTypeFilterId((prev) =>
                    String(prev || "") === String(id || "") ? null : id
                  )
                }
              />
              <RoomList
                rooms={roomListData}
                onEditRoom={handleEditItem}
                onDeleteRoom={(roomId) => deleteItem(roomId)}
              />
            </div>
          </section>
        )}

        {false && tab === "Phòng & Giá" && (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1.2fr 1fr",
              gap: 16,
              alignItems: "start",
            }}
          >
            <div style={{ gridColumn: "1 / -1" }}>
              <section
                style={{
                  border: "1px solid #e5e7eb",
                  borderRadius: 12,
                  padding: 16,
                  background: "#fff",
                  boxShadow: "0 10px 30px rgba(0,0,0,0.04)",
                  marginBottom: 16,
                }}
              >
                <h4 style={{ marginTop: 0 }}>Thiết lập giá theo mùa / ngày lễ</h4>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: 16,
                    marginTop: 12,
                  }}
                >
                  <form
                    onSubmit={handleSeasonalSubmit}
                    style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}
                  >
                    <select
                      value={seasonalForm.room_type_id}
                      onChange={(e) =>
                        setSeasonalForm((f) => ({ ...f, room_type_id: e.target.value }))
                      }
                      style={{ padding: 10, borderRadius: 8, border: "1px solid #e5e7eb" }}
                      required
                    >
                      <option value="">Chọn loại phòng</option>
                      {rooms.map((r) => (
                        <option key={r.id || r.room_type_id} value={r.id || r.room_type_id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      placeholder="Tên chương trình (tuỳ chọn)"
                      value={seasonalForm.name}
                      onChange={(e) => setSeasonalForm((f) => ({ ...f, name: e.target.value }))}
                      style={{ padding: 10, borderRadius: 8, border: "1px solid #e5e7eb" }}
                    />
                    <input
                      type="date"
                      value={seasonalForm.start_date}
                      onChange={(e) =>
                        setSeasonalForm((f) => ({ ...f, start_date: e.target.value }))
                      }
                      style={{ padding: 10, borderRadius: 8, border: "1px solid #e5e7eb" }}
                      required
                    />
                    <input
                      type="date"
                      value={seasonalForm.end_date}
                      onChange={(e) =>
                        setSeasonalForm((f) => ({ ...f, end_date: e.target.value }))
                      }
                      style={{ padding: 10, borderRadius: 8, border: "1px solid #e5e7eb" }}
                      required
                    />
                    <input
                      type="number"
                      placeholder="Giá override (VND)"
                      value={seasonalForm.price_override}
                      onChange={(e) =>
                        setSeasonalForm((f) => ({ ...f, price_override: e.target.value }))
                      }
                      style={{ padding: 10, borderRadius: 8, border: "1px solid #e5e7eb" }}
                    />
                    <input
                      type="number"
                      step="0.01"
                      placeholder="Hệ số nhân (vd 1.2)"
                      value={seasonalForm.price_multiplier}
                      onChange={(e) =>
                        setSeasonalForm((f) => ({ ...f, price_multiplier: e.target.value }))
                      }
                      style={{ padding: 10, borderRadius: 8, border: "1px solid #e5e7eb" }}
                    />
                    <textarea
                      placeholder="Ghi chú (tuỳ chọn)"
                      value={seasonalForm.note}
                      onChange={(e) => setSeasonalForm((f) => ({ ...f, note: e.target.value }))}
                      style={{
                        padding: 10,
                        borderRadius: 8,
                        border: "1px solid #e5e7eb",
                        gridColumn: "1 / -1",
                        minHeight: 70,
                      }}
                    />
                    <label
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        gridColumn: "1 / -1",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={seasonalForm.is_active}
                        onChange={(e) =>
                          setSeasonalForm((f) => ({ ...f, is_active: e.target.checked }))
                        }
                      />
                      Kích hoạt bảng giá
                    </label>
                    <button
                      type="submit"
                      style={{
                        padding: "10px 14px",
                        borderRadius: 8,
                        border: "1px solid #e5e7eb",
                        background: "#2563eb",
                        color: "#fff",
                        cursor: "pointer",
                        fontWeight: 600,
                        gridColumn: "1 / -1",
                      }}
                    >
                      Lưu cấu hình giá
                    </button>
                  </form>
                  <div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: 8,
                      }}
                    >
                      <strong>Danh sách cấu hình</strong>
                      <button
                        onClick={() => fetchSeasonalPricing({ force: true })}
                        style={{
                          padding: "6px 10px",
                          borderRadius: 8,
                          border: "1px solid #e5e7eb",
                          background: "#fff",
                          cursor: "pointer",
                        }}
                      >
                        Tải lại
                      </button>
                    </div>
                    {seasonalLoading && <p>Đang tải bảng giá...</p>}
                    {seasonalError && (
                      <p style={{ color: "red" }}>
                        {seasonalError.message || seasonalError.detail || String(seasonalError)}
                      </p>
                    )}
                    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                      {seasonalPricing.length === 0 && !seasonalLoading && (
                        <p style={{ color: "#6b7280" }}>Chưa có cấu hình nào.</p>
                      )}
                      {seasonalPricing.map((item) => (
                        <div
                          key={item.id}
                          style={{
                            border: "1px solid #e5e7eb",
                            borderRadius: 10,
                            padding: 10,
                            display: "grid",
                            gridTemplateColumns: "1fr auto",
                            gap: 8,
                          }}
                        >
                          <div>
                            <div style={{ fontWeight: 700 }}>
                              {item.name || "Giá theo mùa"} · {getRoomTypeName(item.room_type_id)}
                            </div>
                            <div style={{ color: "#6b7280", fontSize: 13 }}>
                              {item.start_date} → {item.end_date}
                            </div>
                            <div style={{ color: "#4b5563", fontSize: 13 }}>
                              {item.price_override
                                ? `Giá: ${item.price_override}`
                                : `Hệ số: ${item.price_multiplier || 1}`}
                              {" · "}
                              {item.is_active ? "Đang áp dụng" : "Tạm tắt"}
                            </div>
                          </div>
                          <button
                            onClick={() => handleSeasonalDelete(item.id)}
                            style={{
                              padding: "6px 10px",
                              borderRadius: 8,
                              border: "1px solid #ef4444",
                              background: "#fee2e2",
                              color: "#b91c1c",
                              cursor: "pointer",
                              height: 36,
                            }}
                          >
                            Xoá
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </section>
            </div>
          {/* Rooms list */}
          <section
            style={{
              border: "1px solid #e5e7eb",
              borderRadius: 12,
              padding: 16,
              background: "#fff",
              boxShadow: "0 10px 30px rgba(0,0,0,0.04)",
              minHeight: 360,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 12,
              }}
            >
              <h3 style={{ margin: 0 }}>Danh sách phòng</h3>
              <button
                onClick={() => fetchRooms({ force: true })}
                style={{
                  padding: "8px 12px",
                  borderRadius: 8,
                  border: "1px solid #e5e7eb",
                  background: "#fff",
                  cursor: "pointer",
                }}
              >
                Tải lại
              </button>
            </div>
            {loading && <p>Đang tải...</p>}
            {error && (
              <p style={{ color: "red" }}>
                {error.message || error.detail || String(error)}
              </p>
            )}
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {rooms.map((r) => (
                <div
                  key={r.id || r.room_type_id}
                  style={{
                    border: "1px solid #e5e7eb",
                    borderRadius: 10,
                    padding: 12,
                    display: "grid",
                    gridTemplateColumns: "1fr auto",
                    gap: 8,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700 }}>{r.name}</div>
                    <div style={{ color: "#4b5563", fontSize: 13 }}>
                      {r.area || ""} · 👤 {r.max_adults || 2} ·{" "}
                      {formatRoomPrice(r.base_price || 0, r.currency || "USD")}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button
                      onClick={() => handleEdit(r)}
                      style={{
                        padding: "6px 10px",
                        borderRadius: 8,
                        border: "1px solid #e5e7eb",
                        background: "#fff",
                        cursor: "pointer",
                      }}
                    >
                      Sửa
                    </button>
                    <button
                      onClick={() => handleDelete(r.room_type_id || r.id)}
                      style={{
                        padding: "6px 10px",
                        borderRadius: 8,
                        border: "1px solid #ef4444",
                        background: "#fff1f2",
                        color: "#b91c1c",
                        cursor: deleteBusy ? "not-allowed" : "pointer",
                      }}
                      disabled={deleteBusy}
                    >
                      Xóa
                    </button>
                  </div>
                </div>
              ))}
              {rooms.length === 0 && !loading && <p>Chưa có phòng.</p>}
            </div>
          </section>

          {/* Form RoomType */}
          <section
            style={{
              border: "1px solid #e5e7eb",
              borderRadius: 12,
              padding: 16,
              background: "#fff",
              boxShadow: "0 10px 30px rgba(0,0,0,0.04)",
            }}
          >
            <h3 style={{ marginTop: 0 }}>
              {isEditing ? "Chỉnh sửa phòng" : "Thêm loại phòng"}
            </h3>
            <form
              onSubmit={handleSubmit}
              style={{ display: "grid", gap: 10 }}
            >
              <input
                name="name"
                placeholder="Tên phòng"
                value={form.name}
                onChange={handleChange}
                required
                style={{ padding: 10, borderRadius: 8, border: "1px solid #e5e7eb" }}
              />
              <input
                name="slug"
                placeholder="Slug (auto nếu bỏ trống)"
                value={form.slug}
                onChange={handleChange}
                style={{ padding: 10, borderRadius: 8, border: "1px solid #e5e7eb" }}
              />
              <input
                name="area"
                placeholder="Khu vực / địa chỉ"
                value={form.area}
                onChange={handleChange}
                style={{ padding: 10, borderRadius: 8, border: "1px solid #e5e7eb" }}
              />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <select
                  name="type"
                  value={form.type}
                  onChange={handleChange}
                  style={{ padding: 10, borderRadius: 8, border: "1px solid #e5e7eb" }}
                >
                  <option value="Room">Phòng</option>
                  <option value="Suite">Suite</option>
                </select>
                <input
                  name="stars"
                  type="number"
                  min="1"
                  max="5"
                  value={form.stars}
                  onChange={handleChange}
                  style={{ padding: 10, borderRadius: 8, border: "1px solid #e5e7eb" }}
                />
              </div>
              <textarea
                name="description"
                placeholder="Mô tả"
                value={form.description}
                onChange={handleChange}
                rows={3}
                style={{ padding: 10, borderRadius: 8, border: "1px solid #e5e7eb" }}
              />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <input
                  name="base_price"
                  type="number"
                  placeholder="Giá cơ bản"
                  value={form.base_price}
                  onChange={handleChange}
                  style={{ padding: 10, borderRadius: 8, border: "1px solid #e5e7eb" }}
                  required
                />
                <input
                  name="currency"
                  placeholder="Tiền tệ"
                  value={form.currency}
                  onChange={handleChange}
                  style={{ padding: 10, borderRadius: 8, border: "1px solid #e5e7eb" }}
                />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <input
                  name="max_adults"
                  type="number"
                  placeholder="Số người lớn tối đa"
                  value={form.max_adults}
                  onChange={handleChange}
                  style={{ padding: 10, borderRadius: 8, border: "1px solid #e5e7eb" }}
                />
                <input
                  name="max_children"
                  type="number"
                  placeholder="Số trẻ em tối đa"
                  value={form.max_children}
                  onChange={handleChange}
                  style={{ padding: 10, borderRadius: 8, border: "1px solid #e5e7eb" }}
                />
              </div>
              <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <input
                  type="checkbox"
                  name="breakfast_included"
                  checked={form.breakfast_included}
                  onChange={handleChange}
                />
                Bao gồm bữa sáng
              </label>

              {error && (
                <div style={{ color: "red", fontSize: 13 }}>
                  {error.message || error.detail || String(error)}
                </div>
              )}

              <div style={{ display: "flex", gap: 8 }}>
                <button
                  type="submit"
                  disabled={saving}
                  style={{
                    padding: "10px 14px",
                    borderRadius: 8,
                    border: "none",
                    background: "#2563eb",
                    color: "#fff",
                    cursor: saving ? "not-allowed" : "pointer",
                    fontWeight: 600,
                  }}
                >
                  {saving ? "Đang lưu..." : isEditing ? "Cập nhật" : "Tạo mới"}
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  style={{
                    padding: "10px 14px",
                    borderRadius: 8,
                    border: "1px solid #e5e7eb",
                    background: "#fff",
                    cursor: "pointer",
                  }}
                >
                  Đặt lại
                </button>
              </div>
            </form>
          </section>
          </div>
        )}

        {/* Physical rooms management */}
        {false && tab === "Phòng & Giá" && (
          <div
            style={{
              marginTop: 20,
              display: "grid",
              gridTemplateColumns: "1.2fr 1fr",
              gap: 16,
              alignItems: "start",
            }}
          >
          <section
            style={{
              border: "1px solid #e5e7eb",
              borderRadius: 12,
              padding: 16,
              background: "#fff",
              boxShadow: "0 10px 30px rgba(0,0,0,0.04)",
              minHeight: 360,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 12,
              }}
            >
              <h3 style={{ margin: 0 }}>Phòng thực (phòng cụ thể)</h3>
              <button
                onClick={() => fetchRoomItems({ force: true })}
                style={{
                  padding: "8px 12px",
                  borderRadius: 8,
                  border: "1px solid #e5e7eb",
                  background: "#fff",
                  cursor: "pointer",
                }}
              >
                Tải lại
              </button>
            </div>
            {roomItemsLoading && <p>Đang tải phòng...</p>}
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {roomItems.map((ri) => (
                <div
                  key={ri.id || ri.room_id}
                  style={{
                    border: "1px solid #e5e7eb",
                    borderRadius: 10,
                    padding: 12,
                    display: "grid",
                    gridTemplateColumns: "1fr auto",
                    gap: 8,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700 }}>
                      {ri.room_number || "(chưa có số)"} · {ri.status}
                    </div>
                    <div style={{ color: "#4b5563", fontSize: 13 }}>
                      Loại: {ri.room_type?.name || ri.room_type_id || "--"}
                      {ri.floor ? ` · Tầng ${ri.floor}` : ""}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button
                      onClick={() => handleEditItem(ri)}
                      style={{
                        padding: "6px 10px",
                        borderRadius: 8,
                        border: "1px solid #e5e7eb",
                        background: "#fff",
                        cursor: "pointer",
                      }}
                    >
                      Sửa
                    </button>
                    <button
                      onClick={() => deleteItem(ri.room_id || ri.id)}
                      style={{
                        padding: "6px 10px",
                        borderRadius: 8,
                        border: "1px solid #ef4444",
                        background: "#fff1f2",
                        color: "#b91c1c",
                        cursor: deleteItemBusy ? "not-allowed" : "pointer",
                      }}
                      disabled={deleteItemBusy}
                    >
                      Xóa
                    </button>
                  </div>
                </div>
              ))}
              {roomItems.length === 0 && !roomItemsLoading && (
                <p>Chưa có phòng thực.</p>
              )}
            </div>
          </section>

          <section
            style={{
              border: "1px solid #e5e7eb",
              borderRadius: 12,
              padding: 16,
              background: "#fff",
              boxShadow: "0 10px 30px rgba(0,0,0,0.04)",
            }}
          >
            <h3 style={{ marginTop: 0 }}>
              {selectedItemId ? "Chỉnh sửa phòng" : "Thêm phòng mới"}
            </h3>
            <form
              onSubmit={submitItem}
              style={{ display: "grid", gap: 10 }}
            >
              <input
                name="room_number"
                placeholder="Số phòng"
                value={itemForm.room_number}
                onChange={(e) =>
                  setItemForm((f) => ({ ...f, room_number: e.target.value }))
                }
                required
                style={{ padding: 10, borderRadius: 8, border: "1px solid #e5e7eb" }}
              />
              <input
                name="floor"
                type="number"
                placeholder="Tầng"
                value={itemForm.floor}
                onChange={(e) =>
                  setItemForm((f) => ({ ...f, floor: e.target.value }))
                }
                style={{ padding: 10, borderRadius: 8, border: "1px solid #e5e7eb" }}
              />
              <select
                name="status"
                value={itemForm.status}
                onChange={(e) =>
                  setItemForm((f) => ({ ...f, status: e.target.value }))
                }
                style={{ padding: 10, borderRadius: 8, border: "1px solid #e5e7eb" }}
              >
                <option value="available">Trống</option>
                <option value="occupied">Đã đặt</option>
                <option value="maintenance">Bảo trì</option>
              </select>
              <select
                name="room_type_id"
                value={itemForm.room_type_id}
                onChange={(e) =>
                  setItemForm((f) => ({ ...f, room_type_id: e.target.value }))
                }
                required
                style={{ padding: 10, borderRadius: 8, border: "1px solid #e5e7eb" }}
              >
                <option value="">Chọn loại phòng</option>
                {rooms.map((rt) => (
                  <option key={rt.id || rt.room_type_id} value={rt.room_type_id || rt.id}>
                    {rt.name}
                  </option>
                ))}
              </select>
              <div
                style={{
                  border: "1px solid #e5e7eb",
                  borderRadius: 10,
                  padding: 10,
                }}
              >
                <div style={{ fontWeight: 600, marginBottom: 8 }}>
                  Chọn tiện ích
                </div>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
                    gap: 6,
                  }}
                >
                  {featureChoices.map((name) => {
                    const checked = itemForm.featureSelections.includes(name);
                    return (
                      <label
                        key={name}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 6,
                          fontSize: 13,
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => {
                            setItemForm((f) => {
                                const exists = f.featureSelections.includes(name);
                              const next = exists
                                  ? f.featureSelections.filter((x) => x !== name)
                                  : [...f.featureSelections, name];
                              return { ...f, featureSelections: next };
                            });
                          }}
                        />
                        {name}
                      </label>
                    );
                  })}
                </div>
              </div>
              <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13 }}>
                Ảnh (URL)
                <input
                  name="image"
                  placeholder="Dán URL ảnh hoặc chọn tệp"
                  value={itemForm.image}
                  onChange={(e) =>
                    setItemForm((f) => ({ ...f, image: e.target.value }))
                  }
                  style={{ padding: 10, borderRadius: 8, border: "1px solid #e5e7eb" }}
                />
              </label>
              <label
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                  fontSize: 13,
                  border: "1px dashed #e5e7eb",
                  borderRadius: 10,
                  padding: 10,
                }}
              >
                Hoặc tải ảnh từ máy
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = (ev) => {
                      const dataUrl = ev.target?.result || "";
                      setItemForm((f) => ({ ...f, image: dataUrl }));
                    };
                    reader.readAsDataURL(file);
                  }}
                  style={{ fontSize: 12 }}
                />
                <span style={{ color: "#6b7280" }}>Lưu ý: ảnh được lưu dạng data URL</span>
              </label>
              {itemForm.image && (
                <img
                  src={itemForm.image}
                  alt="Preview"
                  style={{
                    width: "100%",
                    maxHeight: 160,
                    objectFit: "cover",
                    borderRadius: 8,
                    border: "1px solid #e5e7eb",
                  }}
                />
              )}

              {error && (
                <div style={{ color: "red", fontSize: 13 }}>
                  {error.message || error.detail || String(error)}
                </div>
              )}

              <div style={{ display: "flex", gap: 8 }}>
                <button
                  type="submit"
                  disabled={savingItem}
                  style={{
                    padding: "10px 14px",
                    borderRadius: 8,
                    border: "none",
                    background: "#2563eb",
                    color: "#fff",
                    cursor: savingItem ? "not-allowed" : "pointer",
                    fontWeight: 600,
                  }}
                >
                  {savingItem ? "Đang lưu..." : selectedItemId ? "Cập nhật" : "Tạo mới"}
                </button>
                <button
                  type="button"
                  onClick={resetItem}
                  style={{
                    padding: "10px 14px",
                    borderRadius: 8,
                    border: "1px solid #e5e7eb",
                    background: "#fff",
                    cursor: "pointer",
                  }}
                >
                  Đặt lại
                </button>
              </div>
            </form>
          </section>
          </div>
        )}

        {tab === "CRM" && (
          <section
            style={{
              border: "1px solid #e5e7eb",
              borderRadius: 12,
              padding: 16,
              background: "#fff",
              boxShadow: "0 10px 30px rgba(0,0,0,0.04)",
              marginBottom: 16,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
              <h3 style={{ margin: 0 }}>CRM & hanh vi khach hang</h3>
              <button
                onClick={() => fetchCustomerStats({ force: true })}
                style={{
                  padding: "8px 12px",
                  borderRadius: 8,
                  border: "1px solid #e5e7eb",
                  background: "#fff",
                  cursor: "pointer",
                }}
              >
                Tai lai
              </button>
            </div>
            <p style={{ marginTop: 8, color: "#6b7280", fontSize: 13 }}>
              Map tu de xuat dashboard hoan chinh: uu tien loyalty, phan khuc VIP, chien dich remarketing.
            </p>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: 10,
                marginTop: 12,
              }}
            >
              <div style={{ border: "1px solid #e5e7eb", borderRadius: 10, padding: 12, background: "#f8fafc" }}>
                <div style={{ fontSize: 12, color: "#6b7280" }}>Tong khach co booking</div>
                <div style={{ fontSize: 20, fontWeight: 700 }}>{sortedCustomerStats.length}</div>
              </div>
              <div style={{ border: "1px solid #e5e7eb", borderRadius: 10, padding: 12, background: "#f8fafc" }}>
                <div style={{ fontSize: 12, color: "#6b7280" }}>Top doanh thu khach</div>
                <div style={{ fontSize: 20, fontWeight: 700 }}>
                  {customerRevenueTopData[0]?.label || "Chua co"}
                </div>
              </div>
            </div>

            <div style={{ marginTop: 12 }}>
              <ChartCard title="Top khach theo doanh thu">
                {customerRevenueTopData.length > 0 ? (
                  <BarChart data={customerRevenueTopData} />
                ) : (
                  <p style={{ margin: 0, color: "#6b7280" }}>Chua co du lieu</p>
                )}
              </ChartCard>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                gap: 10,
                marginTop: 12,
              }}
            >
              {sortedCustomerStats.slice(0, 8).map((c, idx) => (
                <div
                  key={`${c.user_id || c.guest_email || idx}-crm-${idx}`}
                  style={{
                    border: "1px solid #e5e7eb",
                    borderRadius: 10,
                    padding: 12,
                    display: "grid",
                    gap: 6,
                  }}
                >
                  <div style={{ fontWeight: 700 }}>
                    {c.guest_full_name || c.guest_email || `Nguoi dung ${c.user_id || ""}`}
                  </div>
                  <div style={{ color: "#4b5563", fontSize: 13 }}>
                    Email: {c.guest_email || "--"} · SDT: {c.guest_phone || "--"}
                  </div>
                  <div style={{ fontSize: 13 }}>
                    Luot dat: <strong>{c.booking_count}</strong>
                  </div>
                  <div style={{ fontSize: 13 }}>
                    Doanh thu: <strong>{formatRoomPrice(c.total_revenue || 0, "USD")}</strong>
                  </div>
                </div>
              ))}
              {sortedCustomerStats.length === 0 && !customerStatsLoading && (
                <p>Chua co du lieu khach hang.</p>
              )}
            </div>
          </section>
        )}

        {tab === "Lộ trình triển khai" && (
          <section
            style={{
              border: "1px solid #e5e7eb",
              borderRadius: 12,
              padding: 16,
              background: "#fff",
              boxShadow: "0 10px 30px rgba(0,0,0,0.04)",
              marginBottom: 16,
            }}
          >
            <h3 style={{ marginTop: 0 }}>Map de xuat dashboard hoan chinh vao code hien tai</h3>
            <p style={{ color: "#6b7280", fontSize: 13 }}>
              Bang nay gan truc tiep module nghiep vu -&gt; tab hien co -&gt; API dang dung -&gt; buoc tiep theo.
            </p>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                gap: 10,
                marginTop: 12,
              }}
            >
              {ADMIN_MODULE_MAP.map((m) => {
                const badge = STATUS_META[m.status] || STATUS_META.planned;
                return (
                  <div
                    key={m.name}
                    style={{
                      border: "1px solid #e5e7eb",
                      borderRadius: 10,
                      padding: 12,
                      display: "grid",
                      gap: 6,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                      <strong>{m.name}</strong>
                      <span
                        style={{
                          fontSize: 12,
                          padding: "2px 8px",
                          borderRadius: 999,
                          background: badge.bg,
                          color: badge.color,
                          fontWeight: 700,
                        }}
                      >
                        {badge.label}
                      </span>
                    </div>
                    <div style={{ fontSize: 13, color: "#4b5563" }}>
                      Tab hien tai: <strong>{m.currentTab}</strong>
                    </div>
                    <div style={{ fontSize: 13, color: "#4b5563" }}>
                      API hien dung: <strong>{m.api}</strong>
                    </div>
                    <div style={{ fontSize: 13 }}>
                      Viec tiep theo: {m.nextAction}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

      </main>
      <Footer />
    </div>
  );
};

export default AdminDashboard;

