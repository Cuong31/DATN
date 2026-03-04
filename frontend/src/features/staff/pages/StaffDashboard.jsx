"use client";
import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "../../../shared/components/layout/Navbar";
import Footer from "../../../shared/components/layout/Footer";
import { getBookings, updateBooking } from "../../../lib/api/bookings";
import {
  listRoomItems,
  updateRoomItem,
  getRoomStats,
} from "../../../lib/api/roomItems";
import {
  getRooms as getRoomTypes,
  updateRoom as updateRoomType,
} from "../../../lib/api/rooms";
import { useAuth } from "../../../lib/hooks/useAuth";
import { formatRoomPrice } from "../../../lib/utils/pricing";
import {
  listHousekeeping,
  upsertHousekeeping,
  listPayments,
  upsertPayment,
  listServiceCharges,
  createServiceCharge,
  listGuestInfo,
  upsertGuestInfo,
} from "../../../lib/api/staff";

const TABS = [
  "Đặt phòng hôm nay",
  "Buồng phòng",
  "Khách hàng",
  "Thanh toán",
  "Dịch vụ",
  "Thông báo",
];

const SERVICE_LABELS = {
  food: "Ăn uống",
  laundry: "Giặt là",
  spa: "Spa",
  other: "Khác",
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

const BarChart = ({ data, height = 140 }) => {
  const max = Math.max(...data.map((d) => Number(d.value) || 0), 1);
  const barWidth = data.length > 0 ? 100 / data.length : 100;
  return (
    <div>
      <svg viewBox="0 0 100 100" width="100%" height={height}>
        {data.map((d, idx) => {
          const value = Number(d.value) || 0;
          const h = (value / max) * 80;
          const x = idx * barWidth + 5;
          const y = 90 - h;
          const w = barWidth - 8;
          return (
            <g key={`${d.label}-${idx}`}>
              <rect
                x={x}
                y={y}
                width={w}
                height={h}
                rx="2"
                fill={d.color || chartColors[idx % chartColors.length]}
              />
            </g>
          );
        })}
        <line x1="2" y1="90" x2="98" y2="90" stroke="#e5e7eb" strokeWidth="1" />
      </svg>
      <div style={{ display: "grid", gap: 6 }}>
        {data.map((d, idx) => (
          <div key={`${d.label}-bar-${idx}`} style={{ display: "flex", gap: 8, fontSize: 12 }}>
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
            <strong>{d.value}</strong>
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

const parseFeatureList = (value) => {
  if (!value) return [];
  return String(value)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
};

const toDateKey = (value) => {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return null;
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate()
  ).padStart(2, "0")}`;
};

const StaffDashboard = () => {
  const { authenticated } = useAuth();
  const router = useRouter();
  const [tab, setTab] = useState("Đặt phòng hôm nay");

  // Bookings
  const [bookings, setBookings] = useState([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [bookingError, setBookingError] = useState(null);
  const [bookingStatusFilter, setBookingStatusFilter] = useState("");
  const [bookingQuery, setBookingQuery] = useState("");
  const [bookingDateFrom, setBookingDateFrom] = useState("");
  const [bookingDateTo, setBookingDateTo] = useState("");

  // Rooms (instances)
  const [roomItems, setRoomItems] = useState([]);
  const [roomItemsLoading, setRoomItemsLoading] = useState(false);
  const [roomItemsError, setRoomItemsError] = useState(null);
  const [housekeepingStatus, setHousekeepingStatus] = useState({});
  const [housekeepingNotes, setHousekeepingNotes] = useState({});
  const [roomStatusFilter, setRoomStatusFilter] = useState("");
  const [roomTypeFilter, setRoomTypeFilter] = useState("");
  const [roomFloorFilter, setRoomFloorFilter] = useState("");
  const [housekeepingFilter, setHousekeepingFilter] = useState("");
  const [roomAvailabilityDate, setRoomAvailabilityDate] = useState(() => toDateKey(new Date()) || "");
  const [showOnlyAvailableOnDate, setShowOnlyAvailableOnDate] = useState(true);

  // Room types (pricing)
  const [roomTypes, setRoomTypes] = useState([]);
  const [roomTypesLoading, setRoomTypesLoading] = useState(false);
  const [roomTypesError, setRoomTypesError] = useState(null);
  const [selectedRoomTypeId, setSelectedRoomTypeId] = useState(null);
  // Room stats (reuse admin logic)
  const [roomStats, setRoomStats] = useState([]);
  const [roomStatsLoading, setRoomStatsLoading] = useState(false);
  const [roomStatsError, setRoomStatsError] = useState(null);
  const [roomStatsFilter, setRoomStatsFilter] = useState("all"); // all | topRevenue | topBooking

  const [paymentStatus, setPaymentStatus] = useState({});
  const [paymentDraft, setPaymentDraft] = useState({});
  const [serviceDraft, setServiceDraft] = useState({});
  const [serviceHistory, setServiceHistory] = useState({});
  const [guestInfo, setGuestInfo] = useState({});
  const [customerQuery, setCustomerQuery] = useState("");
  const [paymentQuery, setPaymentQuery] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("");
  const [serviceQuery, setServiceQuery] = useState("");
  const [serviceTypeFilter, setServiceTypeFilter] = useState("");

  // Reports
  const totalRevenue = useMemo(() => {
    return bookings
      .filter((b) => ["confirmed", "checked_in", "completed"].includes(b.status))
      .reduce((sum, b) => sum + (Number(b.total_price) || 0), 0);
  }, [bookings]);
  const totalPending = useMemo(() => {
    return bookings
      .filter((b) => b.status === "pending")
      .reduce((sum, b) => sum + (Number(b.total_price) || 0), 0);
  }, [bookings]);

  const todayKey = useMemo(() => toDateKey(new Date()), []);

  const todayCheckins = useMemo(() => {
    return bookings.filter(
      (b) => toDateKey(b.check_in_date) === todayKey
    );
  }, [bookings, todayKey]);

  const todayCheckouts = useMemo(() => {
    return bookings.filter(
      (b) => toDateKey(b.check_out_date) === todayKey
    );
  }, [bookings, todayKey]);

  const bookingStatusData = useMemo(() => {
    const order = ["pending", "confirmed", "checked_in", "completed", "cancelled"];
    const map = new Map(order.map((k) => [k, 0]));
    bookings.forEach((b) => {
      const key = b.status || "unknown";
      map.set(key, (map.get(key) || 0) + 1);
    });
    return Array.from(map.entries())
      .map(([label, value], idx) => ({
        label,
        value,
        color: chartColors[idx % chartColors.length],
      }))
      .filter((d) => d.value > 0);
  }, [bookings]);

  const monthlyBookingCountData = useMemo(() => {
    const map = new Map();
    bookings.forEach((b) => {
      const dateStr = b.check_in_date || b.created_at || b.createdAt || b.created || "";
      const key = toMonthKey(dateStr);
      if (!key) return;
      map.set(key, (map.get(key) || 0) + 1);
    });
    return Array.from(map.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([label, value]) => ({ label, value }));
  }, [bookings]);

  const monthlyRevenueData = useMemo(() => {
    const map = new Map();
    const validStatuses = new Set(["confirmed", "checked_in", "completed"]);
    bookings.forEach((b) => {
      if (!validStatuses.has(b.status)) return;
      const dateStr = b.check_in_date || b.created_at || b.createdAt || b.created || "";
      const key = toMonthKey(dateStr);
      if (!key) return;
      map.set(key, (map.get(key) || 0) + (Number(b.total_price) || 0));
    });
    return Array.from(map.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([label, value]) => ({ label, value }));
  }, [bookings]);

  const roomStatusData = useMemo(() => {
    const map = new Map();
    roomItems.forEach((ri) => {
      const key = ri.status || "unknown";
      map.set(key, (map.get(key) || 0) + 1);
    });
    return Array.from(map.entries())
      .map(([label, value], idx) => ({
        label,
        value,
        color: chartColors[idx % chartColors.length],
      }))
      .sort((a, b) => b.value - a.value);
  }, [roomItems]);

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

  const roomTypePriceData = useMemo(() => {
    return roomTypes.slice(0, 6).map((rt, idx) => ({
      label: rt.name || rt.slug || `Type ${idx + 1}`,
      value: Number(rt.base_price) || 0,
      color: chartColors[idx % chartColors.length],
    }));
  }, [roomTypes]);

  const roomsNeedCleaning = useMemo(() => {
    return roomItems.filter((ri) => {
      const key = ri.room_id || ri.id;
      return housekeepingStatus[key] === "dirty";
    });
  }, [roomItems, housekeepingStatus]);

  const notifications = useMemo(() => {
    const items = [];
    if (todayCheckins.length > 0) {
      items.push({
        type: "checkin",
        text: `Hôm nay có ${todayCheckins.length} khách check-in.`,
      });
    }
    if (todayCheckouts.length > 0) {
      items.push({
        type: "checkout",
        text: `Hôm nay có ${todayCheckouts.length} khách check-out.`,
      });
    }
    const pendingBookings = bookings.filter((b) => b.status === "pending");
    if (pendingBookings.length > 0) {
      items.push({
        type: "new",
        text: `Có ${pendingBookings.length} đặt phòng mới (chờ xác nhận).`,
      });
    }
    if (roomsNeedCleaning.length > 0) {
      items.push({
        type: "housekeeping",
        text: `Có ${roomsNeedCleaning.length} phòng cần dọn gấp.`,
      });
    }
    return items;
  }, [bookings, roomsNeedCleaning, todayCheckins, todayCheckouts]);

  // Fetchers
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

  const fetchRoomItems = async () => {
    setRoomItemsLoading(true);
    const res = await listRoomItems();
    if (res.success) {
      const data = Array.isArray(res.data) ? res.data : res.data.results || [];
      setRoomItems(data);
      setRoomItemsError(null);
    } else {
      setRoomItemsError(res.error);
    }
    setRoomItemsLoading(false);
  };

  const fetchRoomTypes = async () => {
    setRoomTypesLoading(true);
    const res = await getRoomTypes();
    if (res.success) {
      const data = Array.isArray(res.data) ? res.data : res.data.results || [];
      setRoomTypes(data);
      setRoomTypesError(null);
    } else {
      setRoomTypesError(res.error);
    }
    setRoomTypesLoading(false);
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

  const fetchHousekeeping = async () => {
    const res = await listHousekeeping();
    if (res.success) {
      const rows = Array.isArray(res.data) ? res.data : res.data.results || [];
      const statusMap = {};
      const noteMap = {};
      rows.forEach((row) => {
        const roomId = row.room_id || row.room || row.room_id;
        if (!roomId) return;
        statusMap[roomId] = row.status || "clean";
        noteMap[roomId] = row.note || "";
      });
      setHousekeepingStatus(statusMap);
      setHousekeepingNotes(noteMap);
    }
  };

  const fetchPayments = async () => {
    const res = await listPayments();
    if (res.success) {
      const rows = Array.isArray(res.data) ? res.data : res.data.results || [];
      const statusMap = {};
      const draftMap = {};
      rows.forEach((row) => {
        const bookingId = row.booking_id || row.booking || row.booking_id;
        if (!bookingId) return;
        statusMap[bookingId] = row.status === "paid";
        draftMap[bookingId] = {
          method: row.method || "cash",
          amount: row.amount || "",
          note: row.note || "",
        };
      });
      setPaymentStatus(statusMap);
      setPaymentDraft((prev) => ({ ...draftMap, ...prev }));
    }
  };

  const fetchServiceCharges = async () => {
    const res = await listServiceCharges();
    if (res.success) {
      const rows = Array.isArray(res.data) ? res.data : res.data.results || [];
      const historyMap = {};
      rows.forEach((row) => {
        const bookingId = row.booking_id || row.booking || row.booking_id;
        if (!bookingId) return;
        if (!historyMap[bookingId]) historyMap[bookingId] = [];
        historyMap[bookingId].push({
          type: row.service_type,
          amount: row.amount,
          note: row.note,
          createdAt: row.created_at,
        });
      });
      setServiceHistory(historyMap);
    }
  };

  const fetchGuestInfo = async () => {
    const res = await listGuestInfo();
    if (res.success) {
      const rows = Array.isArray(res.data) ? res.data : res.data.results || [];
      const map = {};
      rows.forEach((row) => {
        const bookingId = row.booking_id || row.booking || row.booking_id;
        if (!bookingId) return;
        map[bookingId] = {
          id_type: row.id_type || "cccd",
          id_number: row.id_number || "",
        };
      });
      setGuestInfo(map);
    }
  };

  useEffect(() => {
    if (!authenticated) return;
    fetchBookings();
    fetchRoomItems();
    fetchRoomTypes();
    fetchRoomStats();
    fetchHousekeeping();
    fetchPayments();
    fetchServiceCharges();
    fetchGuestInfo();
  }, [authenticated]);

  useEffect(() => {
    if (!selectedRoomTypeId && roomTypes.length > 0) {
      const firstId = roomTypes[0].room_type_id || roomTypes[0].id;
      setSelectedRoomTypeId(firstId);
    }
  }, [roomTypes, selectedRoomTypeId]);

  // Actions
  const setBookingStatus = async (bookingId, status) => {
    const res = await updateBooking(bookingId, { status });
    if (res.success) {
      await fetchBookings();
      await fetchRoomItems();
      await fetchRoomTypes();
    } else {
      alert(res.error?.message || "Cập nhật đặt phòng thất bại");
    }
  };

  const updateRoomStatus = async (roomId, status) => {
    const res = await updateRoomItem(roomId, { status });
    if (res.success) {
      await fetchRoomItems();
    } else {
      alert(res.error?.message || "Cập nhật trạng thái phòng thất bại");
    }
  };

  const updatePrice = async (roomTypeId, base_price) => {
    const res = await updateRoomType(roomTypeId, { base_price });
    if (res.success) {
      await fetchRoomTypes();
    } else {
      alert(res.error?.message || "Cập nhật giá thất bại");
    }
  };

  const saveHousekeeping = async (roomId, nextStatus, nextNote) => {
    const res = await upsertHousekeeping({
      room_id: roomId,
      status: nextStatus,
      note: nextNote,
    });
    if (!res.success) {
      alert(res.error?.detail || res.error?.message || "Cập nhật buồng phòng thất bại");
    }
  };

  const saveGuestInfo = async (bookingId, info) => {
    const res = await upsertGuestInfo({
      booking_id: bookingId,
      id_type: info.id_type || "cccd",
      id_number: info.id_number || "",
    });
    if (!res.success) {
      alert(res.error?.detail || res.error?.message || "Cập nhật thông tin khách thất bại");
    }
  };

  const markPaid = async (bookingId) => {
    const draft = paymentDraft[bookingId] || {};
    const amount = Number(draft.amount || 0) || 0;
    const payload = {
      booking_id: bookingId,
      method: draft.method || "cash",
      amount,
      status: "paid",
      note: draft.note || "",
    };
    const res = await upsertPayment(payload);
    if (res.success) {
      setPaymentStatus((prev) => ({ ...prev, [bookingId]: true }));
      setPaymentDraft((prev) => ({
        ...prev,
        [bookingId]: {
          method: payload.method,
          amount: payload.amount,
          note: payload.note || "",
        },
      }));
    } else {
      alert(res.error?.detail || res.error?.message || "Ghi nhận thanh toán thất bại");
    }
  };

  const addServiceCharge = async (bookingId) => {
    const draft = serviceDraft[bookingId] || {};
    const type = draft.type || "";
    const amount = Number(draft.amount) || 0;
    if (!type || amount <= 0) {
      alert("Vui lòng chọn dịch vụ và nhập chi phí hợp lệ.");
      return;
    }
    const res = await createServiceCharge({
      booking_id: bookingId,
      service_type: type,
      amount,
      note: draft.note || "",
    });
    if (res.success) {
      const nextItem = {
        type,
        amount,
        note: draft.note || "",
        createdAt: res.data?.created_at || new Date().toISOString(),
      };
      setServiceHistory((prev) => {
        const list = prev[bookingId] || [];
        return { ...prev, [bookingId]: [...list, nextItem] };
      });
      setServiceDraft((prev) => ({ ...prev, [bookingId]: { type: "", amount: "", note: "" } }));
      fetchBookings();
    } else {
      alert(res.error?.detail || res.error?.message || "Thêm dịch vụ thất bại");
    }
  };

  const filteredBookings = useMemo(() => {
    const query = bookingQuery.trim().toLowerCase();
    return bookings.filter((b) => {
      if (bookingStatusFilter && b.status !== bookingStatusFilter) return false;
      const dateKey = toDateKey(b.check_in_date);
      if (bookingDateFrom && dateKey && dateKey < bookingDateFrom) return false;
      if (bookingDateTo && dateKey && dateKey > bookingDateTo) return false;
      if (!query) return true;
      const haystack = [
        b.guest_full_name,
        b.guest_email,
        b.guest_phone,
        b.room_type?.name,
        b.room_type?.slug,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [bookings, bookingStatusFilter, bookingQuery, bookingDateFrom, bookingDateTo]);

  const filteredRoomItems = useMemo(() => {
    const occupiedStatuses = new Set(["pending", "confirmed", "checked_in", "completed"]);
    const occupiedRoomIds = new Set(
      bookings
        .filter((b) => occupiedStatuses.has(String(b.status || "").toLowerCase()))
        .filter((b) => {
          const checkIn = toDateKey(b.check_in_date);
          const checkOut = toDateKey(b.check_out_date);
          if (!checkIn || !checkOut || !roomAvailabilityDate) return false;
          // Stay covers [check_in_date, check_out_date)
          return roomAvailabilityDate >= checkIn && roomAvailabilityDate < checkOut;
        })
        .map((b) => String(b.room_id || b.room?.room_id || b.room?.id || ""))
        .filter(Boolean)
    );

    return roomItems.filter((ri) => {
      if (roomStatusFilter && ri.status !== roomStatusFilter) return false;
      const typeId = ri.room_type_id || ri.room_type?.room_type_id || ri.room_type?.id;
      if (roomTypeFilter && String(typeId) !== String(roomTypeFilter)) return false;
      if (roomFloorFilter && String(ri.floor || "") !== String(roomFloorFilter)) return false;
      if (housekeepingFilter) {
        const hk = housekeepingStatus[ri.room_id || ri.id] || "clean";
        if (hk !== housekeepingFilter) return false;
      }
      const roomId = String(ri.room_id || ri.id || "");
      const isAvailableOnDate = !occupiedRoomIds.has(roomId);
      if (showOnlyAvailableOnDate && roomAvailabilityDate && !isAvailableOnDate) return false;
      return true;
    });
  }, [
    roomItems,
    bookings,
    roomStatusFilter,
    roomTypeFilter,
    roomFloorFilter,
    housekeepingFilter,
    housekeepingStatus,
    roomAvailabilityDate,
    showOnlyAvailableOnDate,
  ]);

  const filteredCustomerBookings = useMemo(() => {
    const query = customerQuery.trim().toLowerCase();
    if (!query) return bookings;
    return bookings.filter((b) => {
      const info = guestInfo[b.booking_id || b.id] || {};
      const haystack = [
        b.guest_full_name,
        b.guest_email,
        b.guest_phone,
        info.id_number,
        b.room_type?.name,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [bookings, customerQuery, guestInfo]);

  const filteredPaymentBookings = useMemo(() => {
    const query = paymentQuery.trim().toLowerCase();
    const filtered = bookings.filter((b) => {
      const id = b.booking_id || b.id;
      const paid = !!paymentStatus[id];
      if (paymentFilter === "paid" && !paid) return false;
      if (paymentFilter === "unpaid" && paid) return false;
      if (!query) return true;
      const haystack = [
        b.guest_full_name,
        b.guest_email,
        b.guest_phone,
        b.room_type?.name,
        String(id),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
    return [...filtered].sort((a, b) => {
      const ta = new Date(a.created_at || a.createdAt || 0).getTime();
      const tb = new Date(b.created_at || b.createdAt || 0).getTime();
      if (tb !== ta) return tb - ta;
      return Number(b.booking_id || b.id || 0) - Number(a.booking_id || a.id || 0);
    });
  }, [bookings, paymentQuery, paymentFilter, paymentStatus]);

  const filteredServiceBookings = useMemo(() => {
    const query = serviceQuery.trim().toLowerCase();
    return bookings.filter((b) => {
      const id = b.booking_id || b.id;
      if (serviceTypeFilter) {
        const history = serviceHistory[id] || [];
        if (!history.some((h) => h.type === serviceTypeFilter)) return false;
      }
      if (!query) return true;
      const haystack = [
        b.guest_full_name,
        b.guest_email,
        b.guest_phone,
        b.room_type?.name,
        String(id),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [bookings, serviceQuery, serviceTypeFilter, serviceHistory]);

  const availableCountByType = useMemo(() => {
    const map = {};
    roomItems.forEach((ri) => {
      if (ri.status === "available") {
        const key = ri.room_type_id || ri.room_type?.room_type_id || ri.room_type?.id;
        if (!map[key]) map[key] = 0;
        map[key] += 1;
      }
    });
    return map;
  }, [roomItems]);

  const sortedRoomStats = useMemo(() => {
    const arr = Array.isArray(roomStats) ? [...roomStats] : [];
    return arr.sort(
      (a, b) => Number(b.total_revenue || 0) - Number(a.total_revenue || 0)
    );
  }, [roomStats]);

  const filteredRoomStats = useMemo(() => {
    if (!Array.isArray(sortedRoomStats) || sortedRoomStats.length === 0) return [];
    if (roomStatsFilter === "topRevenue") {
      return [...sortedRoomStats].sort(
        (a, b) => Number(b.total_revenue || 0) - Number(a.total_revenue || 0)
      );
    }
    if (roomStatsFilter === "topBooking") {
      return [...sortedRoomStats].sort(
        (a, b) => Number(b.booking_count || 0) - Number(a.booking_count || 0)
      );
    }
    return sortedRoomStats;
  }, [sortedRoomStats, roomStatsFilter]);

  return (
    <div className="staff-dashboard">
      <Navbar />
      <main style={{ maxWidth: 1200, margin: "0 auto", padding: 16 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 12 }}>
          Staff Dashboard
        </h1>

        {!authenticated && (
          <div
            style={{
              border: "1px solid #e5e7eb",
              borderRadius: 12,
              padding: 16,
              background: "#fff",
              boxShadow: "0 10px 30px rgba(0,0,0,0.04)",
            }}
          >
            <p style={{ margin: 0, marginBottom: 8, fontWeight: 600 }}>
              Vui lòng đăng nhập để sử dụng Staff Dashboard.
            </p>
            <button
              onClick={() => router.push("/login")}
              style={{
                padding: "8px 12px",
                borderRadius: 8,
                border: "1px solid #2563eb",
                background: "#2563eb",
                color: "#fff",
                cursor: "pointer",
              }}
            >
              Đi đến đăng nhập
            </button>
          </div>
        )}

        {authenticated && (
        <>

        <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
          {TABS.map((t) => (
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

        {/* Đặt phòng hôm nay */}
        {tab === "Đặt phòng hôm nay" && (
          <section
            style={{
              border: "1px solid #e5e7eb",
              borderRadius: 12,
              padding: 12,
              background: "#fff",
              boxShadow: "0 10px 30px rgba(0,0,0,0.04)",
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
              <div
                style={{
                  border: "1px solid #e5e7eb",
                  borderRadius: 10,
                  padding: 12,
                  background: "#f8fafc",
                }}
              >
                <h3 style={{ marginTop: 0 }}>Khách check-in hôm nay</h3>
                {todayCheckins.length === 0 ? (
                  <p>Không có check-in hôm nay.</p>
                ) : (
                  <div style={{ display: "grid", gap: 8 }}>
                    {todayCheckins.map((b) => {
                      const id = b.booking_id || b.id;
                      return (
                        <div
                          key={id}
                          style={{
                            border: "1px solid #e5e7eb",
                            borderRadius: 8,
                            padding: 10,
                            background: "#fff",
                          }}
                        >
                          <div style={{ fontWeight: 700 }}>
                            {b.guest_full_name || "Khách"} · {b.room_type?.name || "Phòng"}
                          </div>
                          <div style={{ fontSize: 13, color: "#4b5563" }}>
                            {b.check_in_date} → {b.check_out_date}
                          </div>
                          <div style={{ fontSize: 13, color: "#4b5563" }}>
                            SĐT: {b.guest_phone || "--"}
                          </div>
                          <button
                            onClick={() => setBookingStatus(id, "checked_in")}
                            style={{
                              marginTop: 8,
                              padding: "6px 10px",
                              borderRadius: 8,
                              border: "1px solid #2563eb",
                              background: "#2563eb",
                              color: "#fff",
                              cursor: "pointer",
                            }}
                          >
                            Xác nhận check-in
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
              <div
                style={{
                  border: "1px solid #e5e7eb",
                  borderRadius: 10,
                  padding: 12,
                  background: "#f8fafc",
                }}
              >
                <h3 style={{ marginTop: 0 }}>Khách check-out hôm nay</h3>
                {todayCheckouts.length === 0 ? (
                  <p>Không có check-out hôm nay.</p>
                ) : (
                  <div style={{ display: "grid", gap: 8 }}>
                    {todayCheckouts.map((b) => {
                      const id = b.booking_id || b.id;
                      return (
                        <div
                          key={id}
                          style={{
                            border: "1px solid #e5e7eb",
                            borderRadius: 8,
                            padding: 10,
                            background: "#fff",
                          }}
                        >
                          <div style={{ fontWeight: 700 }}>
                            {b.guest_full_name || "Khách"} · {b.room_type?.name || "Phòng"}
                          </div>
                          <div style={{ fontSize: 13, color: "#4b5563" }}>
                            {b.check_in_date} → {b.check_out_date}
                          </div>
                          <div style={{ fontSize: 13, color: "#4b5563" }}>
                            SĐT: {b.guest_phone || "--"}
                          </div>
                          <button
                            onClick={() => setBookingStatus(id, "completed")}
                            style={{
                              marginTop: 8,
                              padding: "6px 10px",
                              borderRadius: 8,
                              border: "1px solid #10b981",
                              background: "#10b981",
                              color: "#fff",
                              cursor: "pointer",
                            }}
                          >
                            Xác nhận check-out
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 8 }}>
              <input
                placeholder="Tìm theo tên, email, SĐT, loại phòng..."
                value={bookingQuery}
                onChange={(e) => setBookingQuery(e.target.value)}
                style={{ padding: 6, borderRadius: 8, border: "1px solid #e5e7eb", minWidth: 240 }}
              />
              <input
                type="date"
                value={bookingDateFrom}
                onChange={(e) => setBookingDateFrom(e.target.value)}
                style={{ padding: 6, borderRadius: 8, border: "1px solid #e5e7eb" }}
              />
              <span style={{ fontSize: 13, color: "#6b7280" }}>→</span>
              <input
                type="date"
                value={bookingDateTo}
                onChange={(e) => setBookingDateTo(e.target.value)}
                style={{ padding: 6, borderRadius: 8, border: "1px solid #e5e7eb" }}
              />
              <label style={{ fontSize: 14 }}>Trạng thái:</label>
              <select
                value={bookingStatusFilter}
                onChange={(e) => setBookingStatusFilter(e.target.value)}
                style={{ padding: 6, borderRadius: 8, border: "1px solid #e5e7eb" }}
              >
                <option value="">Tất cả</option>
                <option value="pending">Chờ xác nhận</option>
                <option value="confirmed">Đã xác nhận</option>
                <option value="checked_in">Đã nhận phòng</option>
                <option value="completed">Hoàn tất</option>
                <option value="cancelled">Đã hủy</option>
              </select>
              <button
                onClick={fetchBookings}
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
            {bookingsLoading && <p>Đang tải đặt phòng...</p>}
            {bookingError && (
              <p style={{ color: "red" }}>
                {bookingError.message || bookingError.detail || String(bookingError)}
              </p>
            )}
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {filteredBookings.map((b) => (
                <div
                  key={b.booking_id || b.id}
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
                      {b.guest_full_name} — {b.room_type?.name || "Phòng"}
                    </div>
                    <div style={{ color: "#4b5563", fontSize: 13 }}>
                      {b.check_in_date} → {b.check_out_date} · {b.num_adults} khách
                    </div>
                    <div style={{ color: "#4b5563", fontSize: 13 }}>
                      Liên hệ: {b.guest_email || "--"} · {b.guest_phone || "--"}
                    </div>
                    <div style={{ color: "#4b5563", fontSize: 13 }}>
                      Trạng thái: {b.status}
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
                      onChange={(e) =>
                        setBookingStatus(b.booking_id || b.id, e.target.value)
                      }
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
              {filteredBookings.length === 0 && !bookingsLoading && (
                <p>Không có đặt phòng.</p>
              )}
            </div>
          </section>
        )}

        {/* Buồng phòng */}
        {tab === "Buồng phòng" && (
          <section
            style={{
              border: "1px solid #e5e7eb",
              borderRadius: 12,
              padding: 12,
              background: "#fff",
              boxShadow: "0 10px 30px rgba(0,0,0,0.04)",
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
              <ChartCard title="Phân bổ trạng thái phòng">
                {roomStatusData.length > 0 ? (
                  <BarChart data={roomStatusData} />
                ) : (
                  <p style={{ margin: 0, color: "#6b7280" }}>Chưa có dữ liệu</p>
                )}
              </ChartCard>
              <ChartCard title="Phòng cần dọn">
                <div style={{ fontSize: 28, fontWeight: 700 }}>
                  {roomsNeedCleaning.length}
                </div>
                <div style={{ color: "#6b7280", fontSize: 13 }}>
                  Đang ở trạng thái bẩn
                </div>
              </ChartCard>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0 }}>Danh sách phòng</h3>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <label style={{ fontSize: 14 }}>Ngày xem trống:</label>
                <input
                  type="date"
                  value={roomAvailabilityDate}
                  onChange={(e) => setRoomAvailabilityDate(e.target.value)}
                  style={{ padding: 6, borderRadius: 8, border: "1px solid #e5e7eb" }}
                />
                <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 14 }}>
                  <input
                    type="checkbox"
                    checked={showOnlyAvailableOnDate}
                    onChange={(e) => setShowOnlyAvailableOnDate(e.target.checked)}
                  />
                  Chỉ hiện phòng trống theo ngày
                </label>
                <button
                  onClick={fetchRoomItems}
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
            </div>
            {roomItemsLoading && <p>Đang tải phòng...</p>}
            {roomItemsError && (
              <p style={{ color: "red" }}>
                {roomItemsError.message || roomItemsError.detail || String(roomItemsError)}
              </p>
            )}

            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 10 }}>
              <label style={{ fontSize: 14 }}>Trạng thái:</label>
              <select
                value={roomStatusFilter}
                onChange={(e) => setRoomStatusFilter(e.target.value)}
                style={{ padding: 6, borderRadius: 8, border: "1px solid #e5e7eb" }}
              >
                <option value="">Tất cả</option>
                <option value="available">Trống</option>
                <option value="occupied">Đang ở</option>
                <option value="maintenance">Bảo trì</option>
              </select>
              <label style={{ fontSize: 14 }}>Loại phòng:</label>
              <select
                value={roomTypeFilter}
                onChange={(e) => setRoomTypeFilter(e.target.value)}
                style={{ padding: 6, borderRadius: 8, border: "1px solid #e5e7eb" }}
              >
                <option value="">Tất cả</option>
                {roomTypes.map((rt) => (
                  <option key={rt.room_type_id || rt.id} value={rt.room_type_id || rt.id}>
                    {rt.name || rt.slug}
                  </option>
                ))}
              </select>
              <label style={{ fontSize: 14 }}>Tầng:</label>
              <input
                placeholder="VD: 3"
                value={roomFloorFilter}
                onChange={(e) => setRoomFloorFilter(e.target.value)}
                style={{ padding: 6, borderRadius: 8, border: "1px solid #e5e7eb", width: 90 }}
              />
              <label style={{ fontSize: 14 }}>Buồng phòng:</label>
              <select
                value={housekeepingFilter}
                onChange={(e) => setHousekeepingFilter(e.target.value)}
                style={{ padding: 6, borderRadius: 8, border: "1px solid #e5e7eb" }}
              >
                <option value="">Tất cả</option>
                <option value="clean">Sạch</option>
                <option value="dirty">Bẩn</option>
                <option value="repair">Đang sửa</option>
              </select>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 10 }}>
              {filteredRoomItems.map((ri) => {
                const roomId = ri.room_id || ri.id;
                const hkStatus = housekeepingStatus[roomId] || "clean";
                const occupiedStatuses = new Set(["pending", "confirmed", "checked_in", "completed"]);
                const isOccupiedOnDate = bookings.some((b) => {
                  const bRoomId = String(b.room_id || b.room?.room_id || b.room?.id || "");
                  if (!bRoomId || bRoomId !== String(roomId)) return false;
                  if (!occupiedStatuses.has(String(b.status || "").toLowerCase())) return false;
                  const checkIn = toDateKey(b.check_in_date);
                  const checkOut = toDateKey(b.check_out_date);
                  if (!checkIn || !checkOut || !roomAvailabilityDate) return false;
                  return roomAvailabilityDate >= checkIn && roomAvailabilityDate < checkOut;
                });
                return (
                  <div
                    key={roomId}
                    style={{
                      border: "1px solid #e5e7eb",
                      borderRadius: 10,
                      padding: 10,
                    }}
                  >
                    <div style={{ fontWeight: 700 }}>
                      {ri.room_number || "(no number)"} · {ri.status}
                    </div>
                    {roomAvailabilityDate && (
                      <div
                        style={{
                          marginTop: 4,
                          display: "inline-block",
                          padding: "2px 8px",
                          borderRadius: 999,
                          fontSize: 12,
                          fontWeight: 600,
                          color: isOccupiedOnDate ? "#b91c1c" : "#166534",
                          background: isOccupiedOnDate ? "#fee2e2" : "#dcfce7",
                          border: isOccupiedOnDate ? "1px solid #fecaca" : "1px solid #bbf7d0",
                        }}
                      >
                        {isOccupiedOnDate
                          ? `Đã có booking ngày ${roomAvailabilityDate}`
                          : `Trống ngày ${roomAvailabilityDate}`}
                      </div>
                    )}
                    <div style={{ color: "#4b5563", fontSize: 13, display: "flex", flexDirection: "column", gap: 2 }}>
                      <span>Loại: {ri.room_type?.name || ri.room_type_id || "--"}</span>
                      {ri.floor ? <span>Tầng: {ri.floor}</span> : null}
                      {parseFeatureList(ri.feature || ri.meta?.feature).length > 0 ? (
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 4 }}>
                          {parseFeatureList(ri.feature || ri.meta?.feature).map((item) => (
                            <span
                              key={`${roomId}-${item}`}
                              style={{
                                border: "1px solid #e5e7eb",
                                borderRadius: 999,
                                padding: "2px 8px",
                                background: "#f8fafc",
                                fontSize: 12,
                                color: "#374151",
                              }}
                            >
                              {item}
                            </span>
                          ))}
                        </div>
                      ) : null}
                    </div>
                    <div style={{ display: "grid", gap: 6, marginTop: 8 }}>
                      <select
                        value={ri.status}
                        onChange={(e) =>
                          updateRoomStatus(roomId, e.target.value)
                        }
                        style={{
                          padding: 6,
                          borderRadius: 8,
                          border: "1px solid #e5e7eb",
                          width: "100%",
                        }}
                      >
                        <option value="available">Trống</option>
                        <option value="occupied">Đang ở</option>
                        <option value="maintenance">Đang dọn</option>
                      </select>
                      <select
                        value={hkStatus}
                        onChange={(e) =>
                          setHousekeepingStatus((prev) => {
                            const next = { ...prev, [roomId]: e.target.value };
                            saveHousekeeping(roomId, next[roomId], housekeepingNotes[roomId] || "");
                            return next;
                          })
                        }
                        style={{
                          padding: 6,
                          borderRadius: 8,
                          border: "1px solid #e5e7eb",
                          width: "100%",
                        }}
                      >
                        <option value="clean">Sạch</option>
                        <option value="dirty">Bẩn</option>
                        <option value="repair">Đang sửa chữa</option>
                      </select>
                      <textarea
                        placeholder="Ghi chú tình trạng phòng"
                        value={housekeepingNotes[roomId] || ""}
                        onChange={(e) =>
                          setHousekeepingNotes((prev) => ({
                            ...prev,
                            [roomId]: e.target.value,
                          }))
                        }
                        onBlur={() =>
                          saveHousekeeping(
                            roomId,
                            housekeepingStatus[roomId] || "clean",
                            housekeepingNotes[roomId] || ""
                          )
                        }
                        rows={2}
                        style={{
                          padding: 8,
                          borderRadius: 8,
                          border: "1px solid #e5e7eb",
                          resize: "vertical",
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            {filteredRoomItems.length === 0 && !roomItemsLoading && (
              <p>Chưa có phòng.</p>
            )}
          </section>
        )}

        {/* Khách hàng */}
        {tab === "Khách hàng" && (
          <section
            style={{
              border: "1px solid #e5e7eb",
              borderRadius: 12,
              padding: 12,
              background: "#fff",
              boxShadow: "0 10px 30px rgba(0,0,0,0.04)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0 }}>Thông tin khách hàng</h3>
              <button
                onClick={fetchBookings}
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
            <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 10 }}>
              <input
                placeholder="Tìm theo tên, email, SĐT, CCCD..."
                value={customerQuery}
                onChange={(e) => setCustomerQuery(e.target.value)}
                style={{ padding: 6, borderRadius: 8, border: "1px solid #e5e7eb", minWidth: 260 }}
              />
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 10, marginTop: 12 }}>
              {filteredCustomerBookings.map((b) => {
                const bookingId = b.booking_id || b.id;
                const info = guestInfo[bookingId] || { id_type: "cccd", id_number: "" };
                return (
                <div
                  key={bookingId}
                  style={{
                    border: "1px solid #e5e7eb",
                    borderRadius: 10,
                    padding: 10,
                  }}
                >
                  <div style={{ fontWeight: 700 }}>
                    {b.guest_full_name || b.guest_email || "Khách"}
                  </div>
                  <div style={{ fontSize: 13, color: "#4b5563" }}>
                    SĐT: {b.guest_phone || "--"}
                  </div>
                  <div style={{ fontSize: 13, color: "#4b5563" }}>
                    CCCD/Hộ chiếu: {info.id_number || "--"}
                  </div>
                  <div style={{ fontSize: 13, color: "#4b5563" }}>
                    Yêu cầu đặc biệt: {b.special_request || "—"}
                  </div>
                  <div style={{ display: "grid", gap: 6, marginTop: 8 }}>
                    <select
                      value={info.id_type || "cccd"}
                      onChange={(e) =>
                        setGuestInfo((prev) => ({
                          ...prev,
                          [bookingId]: { ...info, id_type: e.target.value },
                        }))
                      }
                      onBlur={(e) =>
                        saveGuestInfo(bookingId, {
                          id_type: e.target.value,
                          id_number: guestInfo[bookingId]?.id_number || info.id_number,
                        })
                      }
                      style={{ padding: 6, borderRadius: 8, border: "1px solid #e5e7eb" }}
                    >
                      <option value="cccd">CCCD</option>
                      <option value="passport">Hộ chiếu</option>
                      <option value="other">Khác</option>
                    </select>
                    <input
                      placeholder="Số CCCD/Hộ chiếu"
                      value={info.id_number || ""}
                      onChange={(e) =>
                        setGuestInfo((prev) => ({
                          ...prev,
                          [bookingId]: { ...info, id_number: e.target.value },
                        }))
                      }
                      onBlur={(e) =>
                        saveGuestInfo(bookingId, {
                          id_type: guestInfo[bookingId]?.id_type || info.id_type,
                          id_number: e.target.value,
                        })
                      }
                      style={{ padding: 6, borderRadius: 8, border: "1px solid #e5e7eb" }}
                    />
                  </div>
                </div>
              );
              })}
              {filteredCustomerBookings.length === 0 && <p>Chưa có khách.</p>}
            </div>
          </section>
        )}

        {/* Thanh toán */}
        {tab === "Thanh toán" && (
          <section
            style={{
              border: "1px solid #e5e7eb",
              borderRadius: 12,
              padding: 12,
              background: "#fff",
              boxShadow: "0 10px 30px rgba(0,0,0,0.04)",
            }}
          >
            <h3 style={{ marginTop: 0 }}>Thanh toán tại quầy</h3>
            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 8 }}>
              <input
                placeholder="Tìm theo tên, email, mã đặt phòng..."
                value={paymentQuery}
                onChange={(e) => setPaymentQuery(e.target.value)}
                style={{ padding: 6, borderRadius: 8, border: "1px solid #e5e7eb", minWidth: 240 }}
              />
              <label style={{ fontSize: 14 }}>Trạng thái:</label>
              <select
                value={paymentFilter}
                onChange={(e) => setPaymentFilter(e.target.value)}
                style={{ padding: 6, borderRadius: 8, border: "1px solid #e5e7eb" }}
              >
                <option value="">Tất cả</option>
                <option value="paid">Đã thanh toán</option>
                <option value="unpaid">Chưa thanh toán</option>
              </select>
            </div>
            <div style={{ display: "grid", gap: 10 }}>
              {filteredPaymentBookings.map((b) => {
                const id = b.booking_id || b.id;
                const paid = !!paymentStatus[id];
                const baseAmount = Number(b.total_price || 0);
                const draft = paymentDraft[id] || {
                  method: "cash",
                  amount: baseAmount,
                  note: "",
                };
                return (
                  <div
                    key={id}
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
                        {b.guest_full_name || b.guest_email || "Khách"}
                      </div>
                      <div style={{ fontSize: 13, color: "#4b5563" }}>
                        Đặt phòng #{id} · {b.room_type?.name || "Phòng"}
                      </div>
                      <div style={{ fontSize: 13, color: "#4b5563" }}>
                        Tổng tiền: {formatRoomPrice(baseAmount, b.currency || b.room_type?.currency || "USD")}
                      </div>
                      <div style={{ fontSize: 13, color: paid ? "#059669" : "#b45309" }}>
                        {paid ? "Đã thanh toán" : "Chưa thanh toán"}
                      </div>
                      <div style={{ display: "grid", gap: 6, marginTop: 8 }}>
                        <select
                          value={draft.method || "cash"}
                          onChange={(e) =>
                            setPaymentDraft((prev) => ({
                              ...prev,
                              [id]: { ...draft, method: e.target.value },
                            }))
                          }
                          style={{ padding: 6, borderRadius: 8, border: "1px solid #e5e7eb" }}
                        >
                          <option value="cash">Tiền mặt</option>
                          <option value="card">Thẻ</option>
                          <option value="transfer">Chuyển khoản</option>
                          <option value="other">Khác</option>
                        </select>
                        <input
                          placeholder="Ghi chú thanh toán"
                          value={draft.note || ""}
                          onChange={(e) =>
                            setPaymentDraft((prev) => ({
                              ...prev,
                              [id]: { ...draft, note: e.target.value },
                            }))
                          }
                          style={{ padding: 6, borderRadius: 8, border: "1px solid #e5e7eb" }}
                        />
                      </div>
                    </div>
                    <div style={{ display: "grid", gap: 6 }}>
                      <button
                        onClick={() => markPaid(id)}
                        style={{
                          padding: "6px 10px",
                          borderRadius: 8,
                          border: "1px solid #10b981",
                          background: paid ? "#d1fae5" : "#10b981",
                          color: paid ? "#065f46" : "#fff",
                          cursor: "pointer",
                        }}
                      >
                        Ghi nhận thanh toán
                      </button>
                      <button
                        onClick={() => alert("Đã gửi hóa đơn (demo).")}
                        style={{
                          padding: "6px 10px",
                          borderRadius: 8,
                          border: "1px solid #e5e7eb",
                          background: "#fff",
                          cursor: "pointer",
                        }}
                      >
                        In / gửi hóa đơn
                      </button>
                    </div>
                  </div>
                );
              })}
              {filteredPaymentBookings.length === 0 && <p>Chưa có đặt phòng.</p>}
            </div>
          </section>
        )}

        {/* Dịch vụ bổ sung */}
        {tab === "Dịch vụ" && (
          <section
            style={{
              border: "1px solid #e5e7eb",
              borderRadius: 12,
              padding: 12,
              background: "#fff",
              boxShadow: "0 10px 30px rgba(0,0,0,0.04)",
            }}
          >
            <h3 style={{ marginTop: 0 }}>Dịch vụ phát sinh</h3>
            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 8 }}>
              <input
                placeholder="Tìm theo tên, email, mã đặt phòng..."
                value={serviceQuery}
                onChange={(e) => setServiceQuery(e.target.value)}
                style={{ padding: 6, borderRadius: 8, border: "1px solid #e5e7eb", minWidth: 240 }}
              />
              <label style={{ fontSize: 14 }}>Loại dịch vụ:</label>
              <select
                value={serviceTypeFilter}
                onChange={(e) => setServiceTypeFilter(e.target.value)}
                style={{ padding: 6, borderRadius: 8, border: "1px solid #e5e7eb" }}
              >
                <option value="">Tất cả</option>
                <option value="food">Ăn uống</option>
                <option value="laundry">Giặt là</option>
                <option value="spa">Spa</option>
                <option value="other">Khác</option>
              </select>
            </div>
            <div style={{ display: "grid", gap: 12 }}>
              {filteredServiceBookings.map((b) => {
                const id = b.booking_id || b.id;
                const draft = serviceDraft[id] || { type: "", amount: "", note: "" };
                const history = serviceHistory[id] || [];
                const totalExtra = history.reduce((sum, h) => sum + (Number(h.amount) || 0), 0);
                return (
                  <div
                    key={id}
                    style={{
                      border: "1px solid #e5e7eb",
                      borderRadius: 10,
                      padding: 10,
                    }}
                  >
                    <div style={{ fontWeight: 700 }}>
                      {b.guest_full_name || b.guest_email || "Khách"} · Đặt phòng #{id}
                    </div>
                    <div style={{ fontSize: 13, color: "#4b5563", marginBottom: 8 }}>
                      Tổng chi phí phát sinh: {formatRoomPrice(totalExtra, b.currency || b.room_type?.currency || "USD")}
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 2fr auto", gap: 8 }}>
                      <select
                        value={draft.type}
                        onChange={(e) =>
                          setServiceDraft((prev) => ({
                            ...prev,
                            [id]: { ...draft, type: e.target.value },
                          }))
                        }
                        style={{ padding: 6, borderRadius: 8, border: "1px solid #e5e7eb" }}
                      >
                        <option value="">Chọn dịch vụ</option>
                        <option value="food">Ăn uống</option>
                        <option value="laundry">Giặt là</option>
                        <option value="spa">Spa</option>
                        <option value="other">Khác</option>
                      </select>
                      <input
                        type="number"
                        placeholder="Chi phí"
                        value={draft.amount}
                        onChange={(e) =>
                          setServiceDraft((prev) => ({
                            ...prev,
                            [id]: { ...draft, amount: e.target.value },
                          }))
                        }
                        style={{ padding: 6, borderRadius: 8, border: "1px solid #e5e7eb" }}
                      />
                      <input
                        placeholder="Ghi chú"
                        value={draft.note || ""}
                        onChange={(e) =>
                          setServiceDraft((prev) => ({
                            ...prev,
                            [id]: { ...draft, note: e.target.value },
                          }))
                        }
                        style={{ padding: 6, borderRadius: 8, border: "1px solid #e5e7eb" }}
                      />
                      <button
                        onClick={() => addServiceCharge(id)}
                        style={{
                          padding: "6px 10px",
                          borderRadius: 8,
                          border: "1px solid #2563eb",
                          background: "#2563eb",
                          color: "#fff",
                          cursor: "pointer",
                        }}
                      >
                        Thêm
                      </button>
                    </div>
                    {history.length > 0 && (
                      <div style={{ marginTop: 10, display: "grid", gap: 6 }}>
                        {history.map((h, idx) => (
                          <div
                            key={`${id}-${idx}`}
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              fontSize: 13,
                              color: "#4b5563",
                            }}
                          >
                            <span>{SERVICE_LABELS[h.type] || h.type} {h.note ? `· ${h.note}` : ""}</span>
                            <strong>{formatRoomPrice(Number(h.amount || 0), b.currency || b.room_type?.currency || "USD")}</strong>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
              {filteredServiceBookings.length === 0 && <p>Chưa có đặt phòng.</p>}
            </div>
          </section>
        )}

        {/* Thông báo */}
        {tab === "Thông báo" && (
          <section
            style={{
              border: "1px solid #e5e7eb",
              borderRadius: 12,
              padding: 12,
              background: "#fff",
              boxShadow: "0 10px 30px rgba(0,0,0,0.04)",
            }}
          >
            <h3 style={{ marginTop: 0 }}>Thông báo & nhắc việc</h3>
            <div style={{ display: "grid", gap: 8 }}>
              {notifications.map((n, idx) => (
                <div
                  key={`${n.type}-${idx}`}
                  style={{
                    border: "1px solid #e5e7eb",
                    borderRadius: 10,
                    padding: 10,
                    background: "#f8fafc",
                  }}
                >
                  {n.text}
                </div>
              ))}
              {notifications.length === 0 && <p>Chưa có thông báo.</p>}
            </div>
          </section>
        )}
        </>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default StaffDashboard;

