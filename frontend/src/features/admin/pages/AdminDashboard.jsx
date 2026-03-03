"use client";
import React, { useEffect, useMemo, useState } from "react";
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
import { getBookings, updateBooking } from "../../../lib/api/bookings";
import { getBookingCustomerStats } from "../../../lib/api/bookings";
import { listUsers, updateUserProfile, createUserProfile } from "../../../lib/api/users";
import { deleteUserProfile } from "../../../lib/api/users";
import { useAmenities } from "../../../lib/hooks/useAmenities";
import { formatRoomPrice } from "../../../lib/utils/pricing";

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
const EDIT_TABS = ["Hệ thống & Users", "Phòng & Giá", "Đặt phòng"];
const STATS_TABS = ["Tổng quan", "Báo cáo", "Dịch vụ"];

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

const DonutChart = ({ data, size = 120, thickness = 18 }) => {
  const total = data.reduce((sum, d) => sum + (Number(d.value) || 0), 0);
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

const BarChart = ({ data, height = 140 }) => {
  const max = Math.max(...data.map((d) => Number(d.value) || 0), 1);
  const barWidth = data.length > 0 ? 100 / data.length : 100;
  const barGap = Math.min(2.5, barWidth * 0.2);
  return (
    <div>
      <svg viewBox="0 0 100 100" width="100%" height={height}>
        {data.map((d, idx) => {
          const value = Number(d.value) || 0;
          const h = (value / max) * 80;
          const x = idx * barWidth + barGap / 2;
          const y = 90 - h;
          const w = Math.max(barWidth - barGap, 0.8);
          const label = String(d.label || "");
          const shortLabel = label.length > 10 ? `${label.slice(0, 10)}...` : label;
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
        <line x1="2" y1="90" x2="98" y2="90" stroke="#e5e7eb" strokeWidth="1" />
      </svg>
      <div style={{ display: "grid", gap: 6 }}>
        {data.map((d, idx) => (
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
            <strong>{d.value}</strong>
          </div>
        ))}
      </div>
    </div>
  );
};

const LineChart = ({ data, height = 140 }) => {
  const max = Math.max(...data.map((d) => Number(d.value) || 0), 1);
  const points = data
    .map((d, idx) => {
      const x = data.length > 1 ? (idx / (data.length - 1)) * 96 + 2 : 50;
      const y = 90 - ((Number(d.value) || 0) / max) * 80;
      return `${x},${y}`;
    })
    .join(" ");
  return (
    <div>
      <svg viewBox="0 0 100 100" width="100%" height={height}>
        <polyline
          fill="none"
          stroke="#2563eb"
          strokeWidth="2"
          points={points}
        />
        {data.map((d, idx) => {
          const x = data.length > 1 ? (idx / (data.length - 1)) * 96 + 2 : 50;
          const y = 90 - ((Number(d.value) || 0) / max) * 80;
          return (
            <circle key={`${d.label}-${idx}`} cx={x} cy={y} r="2.5" fill="#2563eb" />
          );
        })}
        <line x1="2" y1="90" x2="98" y2="90" stroke="#e5e7eb" strokeWidth="1" />
      </svg>
      <div style={{ display: "grid", gap: 6 }}>
        {data.map((d, idx) => (
          <div key={`${d.label}-line-${idx}`} style={{ display: "flex", gap: 8, fontSize: 12 }}>
            <span style={{ flex: 1, color: "#4b5563" }}>{d.label}</span>
            <strong>{formatRoomPrice(Number(d.value || 0), "USD")}</strong>
          </div>
        ))}
      </div>
    </div>
  );
};

const toMonthKey = (value) => {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return null;
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
};

const AdminDashboard = () => {
  const [bookings, setBookings] = useState([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [bookingError, setBookingError] = useState(null);
  const [showAllBookings, setShowAllBookings] = useState(false);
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
  const { amenities: dbAmenities } = useAmenities();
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

  const fetchBookings = async () => {
    setBookingsLoading(true);
    const res = await getBookings();
    if (res.success) {
      const data = Array.isArray(res.data) ? res.data : res.data.results || [];
      setBookings(data);
      setBookingError(null);
    } else {
      setBookingError(res.error);
    }
    setBookingsLoading(false);
  };

  const fetchUsers = async () => {
    setUsersLoading(true);
    const res = await listUsers();
    if (res.success) {
      const data = Array.isArray(res.data) ? res.data : res.data.results || [];
      setUsers(data);
      setUserError(null);
    } else {
      setUserError(res.error);
    }
    setUsersLoading(false);
  };

  const fetchRooms = async () => {
    setLoading(true);
    const res = await getRooms();
    if (res.success) {
      const data = Array.isArray(res.data)
        ? res.data
        : res.data.results || [];
      setRooms(data);
      setError(null);
    } else {
      setError(res.error);
    }
    setLoading(false);
  };

  const fetchRoomItems = async () => {
    setRoomItemsLoading(true);
    const res = await listRoomItems();
    if (res.success) {
      const data = Array.isArray(res.data) ? res.data : res.data.results || [];
      setRoomItems(data);
    } else {
      setError(res.error);
    }
    setRoomItemsLoading(false);
  };

  const fetchRoomStats = async () => {
    setRoomStatsLoading(true);
    const res = await getRoomStats();
    if (res.success) {
      const data = Array.isArray(res.data) ? res.data : [];
      setRoomStats(data);
      setRoomStatsError(null);
    } else {
      setRoomStatsError(res.error);
    }
    setRoomStatsLoading(false);
  };

  const fetchAmenityStats = async () => {
    setAmenityStatsLoading(true);
    const res = await getAmenityStats();
    if (res.success) {
      const data = Array.isArray(res.data) ? res.data : [];
      setAmenityStats(data);
      setAmenityStatsError(null);
    } else {
      setAmenityStatsError(res.error);
    }
    setAmenityStatsLoading(false);
  };

  const fetchCustomerStats = async () => {
    setCustomerStatsLoading(true);
    const res = await getBookingCustomerStats();
    if (res.success) {
      const data = Array.isArray(res.data) ? res.data : [];
      setCustomerStats(data);
      setCustomerStatsError(null);
    } else {
      setCustomerStatsError(res.error);
    }
    setCustomerStatsLoading(false);
  };

  const fetchSeasonalPricing = async () => {
    setSeasonalLoading(true);
    try {
      const response = await apiClient.get("/seasonal-pricing/");
      const data = Array.isArray(response.data) ? response.data : response.data.results || [];
      setSeasonalPricing(data);
      setSeasonalError(null);
    } catch (err) {
      setSeasonalError(err.response?.data || err.message);
    }
    setSeasonalLoading(false);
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
      fetchSeasonalPricing();
    } catch (err) {
      setSeasonalError(err.response?.data || err.message);
    }
  };

  const handleSeasonalDelete = async (id) => {
    try {
      await apiClient.delete(`/seasonal-pricing/${id}/`);
      fetchSeasonalPricing();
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
    fetchBookings();
    fetchRooms();
    fetchRoomItems();
    fetchRoomStats();
    fetchAmenityStats();
    fetchCustomerStats();
    fetchUsers();
    fetchSeasonalPricing();
  }, []);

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
      await fetchRooms();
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
      await fetchRooms();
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
      await fetchRoomItems();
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
      await fetchRoomItems();
      if (selectedItemId === id) resetItem();
    } else {
      setError(res.error?.message || res.error?.detail || "Xóa thất bại");
    }
    setDeleteItemBusy(false);
  };

  const updateBookingStatus = async (bookingId, status) => {
    const res = await updateBooking(bookingId, { status });
    if (res.success) {
      await fetchBookings();
      await fetchRoomItems(); // sync availability
    } else {
      alert(res.error?.message || res.error?.detail || "Cập nhật đặt phòng thất bại");
    }
  };

  const updateUserRole = async (id, role) => {
    const res = await updateUserProfile(id, { role });
    if (res.success) {
      await fetchUsers();
    } else {
      alert(res.error?.message || res.error?.detail || "Cập nhật người dùng thất bại");
    }
  };

  const deleteUser = async (id) => {
    if (!confirm("Xóa user này?")) return;
    const res = await deleteUserProfile(id);
    if (res.success) {
      await fetchUsers();
    } else {
      alert(res.error?.message || res.error?.detail || "Xóa user thất bại");
    }
  };

  const sortedBookings = useMemo(() => {
    const arr = Array.isArray(bookings) ? [...bookings] : [];
    return arr.sort((a, b) => {
      const ida = Number(a.booking_id || a.id || 0);
      const idb = Number(b.booking_id || b.id || 0);
      return idb - ida; // newest first
    });
  }, [bookings]);

  const displayBookings = useMemo(() => {
    if (showAllBookings) return sortedBookings;
    return sortedBookings.slice(0, 5);
  }, [sortedBookings, showAllBookings]);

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

  const totalRevenue = useMemo(() => {
    return bookings
      .filter((b) => b.status === "confirmed" || b.status === "checked_in" || b.status === "completed")
      .reduce((sum, b) => sum + (Number(b.total_price) || 0), 0);
  }, [bookings]);

  const totalPending = useMemo(() => {
    return bookings
      .filter((b) => b.status === "pending")
      .reduce((sum, b) => sum + (Number(b.total_price) || 0), 0);
  }, [bookings]);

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

  const monthlyRevenueData = useMemo(() => {
    const map = new Map();
    const validStatuses = new Set(["confirmed", "checked_in", "completed"]);
    const scoped = filterBookingsByRange(
      bookings,
      (b) => b.check_in_date || b.created_at || b.createdAt || b.created || ""
    );
    scoped.forEach((b) => {
      if (!validStatuses.has(b.status)) return;
      const dateStr = b.check_in_date || b.created_at || b.createdAt || b.created || "";
      const key = toMonthKey(dateStr);
      if (!key) return;
      map.set(key, (map.get(key) || 0) + (Number(b.total_price) || 0));
    });
    return Array.from(map.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([label, value]) => ({ label, value }));
  }, [bookings, rangeStartDate, rangeEndDate]);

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
      await fetchUsers();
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
              <ChartCard title="Doanh thu theo tháng" subtitle="Chỉ tính confirmed/checked_in/completed">
                {monthlyRevenueData.length > 0 ? (
                  <LineChart data={monthlyRevenueData} />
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

        {/* Booking management */}
        {tab === "Đặt phòng" && (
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
            <h3 style={{ margin: 0 }}>Tất cả đặt phòng</h3>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                onClick={() => setShowAllBookings((v) => !v)}
                style={{
                  padding: "8px 12px",
                  borderRadius: 8,
                  border: "1px solid #e5e7eb",
                  background: "#fff",
                  cursor: "pointer",
                }}
              >
                {showAllBookings ? "Thu gọn" : "Xem tất cả"}
              </button>
              <button
                onClick={fetchBookings}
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
            Trạng thái hỗ trợ: pending, confirmed, checked_in, completed, cancelled. No-show chưa hỗ trợ API.
          </div>
          {bookingsLoading && <p>Đang tải đặt phòng...</p>}
          {bookingError && (
            <p style={{ color: "red" }}>
              {bookingError.message || bookingError.detail || String(bookingError)}
            </p>
          )}
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 8 }}>
            <div
              style={{
                border: "1px solid #e5e7eb",
                borderRadius: 10,
                padding: 10,
                minWidth: 160,
                background: "#f8fafc",
              }}
            >
              <div style={{ fontSize: 13, color: "#4b5563" }}>Tổng đặt phòng</div>
              <div style={{ fontSize: 20, fontWeight: 700 }}>{bookings.length}</div>
            </div>
            <div
              style={{
                border: "1px solid #e5e7eb",
                borderRadius: 10,
                padding: 10,
                minWidth: 160,
                background: "#f8fafc",
              }}
            >
              <div style={{ fontSize: 13, color: "#4b5563" }}>Doanh thu (confirmed+)</div>
              <div style={{ fontSize: 20, fontWeight: 700 }}>
                {formatRoomPrice(totalRevenue, "USD")}
              </div>
            </div>
            <div
              style={{
                border: "1px solid #e5e7eb",
                borderRadius: 10,
                padding: 10,
                minWidth: 160,
                background: "#fff7ed",
              }}
            >
              <div style={{ fontSize: 13, color: "#92400e" }}>Giá trị đặt phòng chờ xác nhận</div>
              <div style={{ fontSize: 20, fontWeight: 700, color: "#92400e" }}>
                {formatRoomPrice(totalPending, "USD")}
              </div>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 8 }}>
            {displayBookings.map((b) => (
              <div
                key={b.booking_id || b.id}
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
                    #{b.booking_id || b.id} — {b.room_type?.name || "Phòng"}
                  </div>
                  <div style={{ color: "#4b5563", fontSize: 13 }}>
                    {b.check_in_date} → {b.check_out_date} · {b.num_adults} khách
                  </div>
                  <div style={{ color: "#4b5563", fontSize: 13 }}>
                    Khách: {b.guest_full_name} · {b.guest_email || "--"} · {b.guest_phone || "--"}
                  </div>
                  <div style={{ color: "#1f2937", fontSize: 13, marginTop: 4 }}>
                    Ghi chú: {b.special_request || "—"}
                  </div>
                </div>
                <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                  <span style={{ fontWeight: 700 }}>
                    {formatRoomPrice(b.total_price, b.currency || b.room_type?.currency || "USD")}
                  </span>
                  <select
                    value={b.status}
                    onChange={(e) => updateBookingStatus(b.booking_id || b.id, e.target.value)}
                    style={{ padding: 6, borderRadius: 8, border: "1px solid #e5e7eb" }}
                  >
                    <option value="pending">Chờ xác nhận</option>
                    <option value="confirmed">Đã xác nhận</option>
                    <option value="checked_in">Đã nhận phòng</option>
                    <option value="completed">Hoàn tất</option>
                    <option value="cancelled">Đã hủy</option>
                  </select>
                </div>
              </div>
            ))}
            {displayBookings.length === 0 && !bookingsLoading && (
              <p>Chưa có đặt phòng.</p>
            )}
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
                onClick={fetchRoomStats}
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
        {/* Amenity stats */}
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
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                gap: 12,
                marginBottom: 12,
              }}
            >
              <ChartCard title="Top tiện ích theo lượt đặt">
                {amenityTopData.length > 0 ? (
                  <BarChart data={amenityTopData} />
                ) : (
                  <p style={{ margin: 0, color: "#6b7280" }}>Chưa có dữ liệu</p>
                )}
              </ChartCard>
            </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h3 style={{ margin: 0 }}>Thống kê dịch vụ (tiện ích)</h3>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <select
                value={amenitySort}
                onChange={(e) => setAmenitySort(e.target.value)}
                style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #e5e7eb" }}
              >
                <option value="booking">Sắp xếp: Lượt đặt giảm dần</option>
                <option value="name">Sắp xếp: Tên A-Z</option>
              </select>
              <button
                onClick={fetchAmenityStats}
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
          {amenityStatsLoading && <p>Đang tải thống kê dịch vụ...</p>}
          {amenityStatsError && (
            <p style={{ color: "red" }}>
              {amenityStatsError.message || amenityStatsError.detail || String(amenityStatsError)}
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
            {sortedAmenityStats.map((a, idx) => (
              <div
                key={`${a.name || a.code || idx}-${idx}`}
                style={{
                  border: "1px solid #e5e7eb",
                  borderRadius: 10,
                  padding: 12,
                  display: "grid",
                  gap: 6,
                }}
              >
                <div style={{ fontWeight: 700 }}>{a.name || "(không có tên)"}</div>
                <div style={{ color: "#4b5563", fontSize: 13 }}>Loại: {a.type || "--"}</div>
                <div style={{ fontSize: 13 }}>Lượt đặt: <strong>{a.booking_count}</strong></div>
              </div>
            ))}
            {amenityStats.length === 0 && !amenityStatsLoading && (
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
                onClick={fetchCustomerStats}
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
                  Doanh thu: <strong>${c.total_revenue || 0}</strong>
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
              onClick={fetchUsers}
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
                        onClick={fetchSeasonalPricing}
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
                onClick={fetchRooms}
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
        {tab === "Phòng & Giá" && (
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
                onClick={fetchRoomItems}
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

        {tab === "Thanh toán" && (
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
            <h3 style={{ marginTop: 0 }}>Thanh toán & hóa đơn</h3>
            <div style={{ display: "grid", gap: 8, color: "#4b5563" }}>
              <div>• Quản lý phương thức thanh toán (cash/card/transfer)</div>
              <div>• Lịch sử giao dịch, xuất hóa đơn, hoàn tiền</div>
              <div style={{ color: "#b45309" }}>
                Chưa có API quản trị thanh toán tổng hợp. Có thể sử dụng bảng Staff Payments.
              </div>
            </div>
          </section>
        )}

        {tab === "Khuyến mãi" && (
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
            <h3 style={{ marginTop: 0 }}>Khuyến mãi & chính sách</h3>
            <div style={{ display: "grid", gap: 8, color: "#4b5563" }}>
              <div>• Voucher/Coupon</div>
              <div>• Chương trình khuyến mãi</div>
              <div>• Chính sách hủy phòng</div>
            </div>
            <p style={{ color: "#b45309", marginTop: 8 }}>
              Chưa có API quản lý khuyến mãi. Có thể bổ sung model + endpoint khi cần.
            </p>
          </section>
        )}

        {tab === "Cấu hình" && (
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
            <h3 style={{ marginTop: 0 }}>Cấu hình hệ thống</h3>
            <div style={{ display: "grid", gap: 8, color: "#4b5563" }}>
              <div>• Email, SMS</div>
              <div>• Cổng thanh toán</div>
              <div>• Ngôn ngữ, tiền tệ</div>
              <div>• SEO & nội dung website</div>
            </div>
            <p style={{ color: "#b45309", marginTop: 8 }}>
              Chưa có API cấu hình. Có thể bổ sung bảng cấu hình + UI sau.
            </p>
          </section>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default AdminDashboard;

