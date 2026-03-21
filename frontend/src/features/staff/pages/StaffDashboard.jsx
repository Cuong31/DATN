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
import { listAddons } from "../../../lib/api/addons";
import {
  listHousekeeping,
  upsertHousekeeping,
  listPayments,
  upsertPayment,
  listServiceCharges,
  createServiceCharge,
  listGuestInfo,
  listGuestClusterInsights,
  upsertGuestInfo,
} from "../../../lib/api/staff";

const TABS = [
  "Đặt phòng hôm nay",
  "Buồng phòng",
  "Khách hàng",
  "Thanh toán",
  "Dịch vụ",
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

const buildFallbackClusterInsight = (booking) => {
  return {
    cluster_id: null,
    cluster_key: "fallback_similar_guests",
    cluster_label: "Khách có nhu cầu tương tự",
    cluster_name: "Khách có nhu cầu tương tự",
    cluster_description: "Nhóm khách được suy diễn từ ngữ cảnh hiện tại khi chưa đủ dữ liệu hành vi.",
    cluster_source: "fallback",
    recommendations: [],
    reasons: [],
    insights: [],
    top_addons: [],
  };
};

const extractLatestCustomerBookingIds = (bookings = []) => {
  const latestMap = new Map();
  bookings.forEach((booking) => {
    const bookingId = Number(booking?.booking_id || booking?.id || 0);
    if (!bookingId) return;
    const customerKey =
      String(booking?.user_id || "") ||
      String(booking?.guest_email || "") ||
      `booking_${bookingId}`;
    const currentTime = new Date(
      booking?.created_at || booking?.createdAt || booking?.check_in_date || 0
    ).getTime();
    const prev = latestMap.get(customerKey);
    const prevTime = prev
      ? new Date(prev.created_at || prev.createdAt || prev.check_in_date || 0).getTime()
      : -Infinity;
    if (!prev || currentTime >= prevTime) {
      latestMap.set(customerKey, booking);
    }
  });
  return Array.from(latestMap.values())
    .map((booking) => Number(booking?.booking_id || booking?.id || 0))
    .filter(Boolean);
};

const getCustomerIdentity = (booking = {}) => {
  const bookingId = Number(booking?.booking_id || booking?.id || 0);
  const userId = Number(booking?.user_id || 0);
  const email = String(booking?.guest_email || "").trim().toLowerCase();
  const phone = String(booking?.guest_phone || "").trim();

  if (userId) {
    return { customer_key: `user_${userId}`, customer_code: String(userId), user_id: userId };
  }
  if (email) {
    return { customer_key: `email_${email}`, customer_code: email, user_id: null };
  }
  if (phone) {
    return { customer_key: `phone_${phone}`, customer_code: phone, user_id: null };
  }
  return {
    customer_key: `booking_${bookingId || "guest"}`,
    customer_code: bookingId ? `BK-${bookingId}` : "Khach-le",
    user_id: null,
  };
};

const ROOM_VIEW_META = {
  vacant_clean: { label: "Phòng trống - sạch", icon: "✅", color: "#22c55e", bg: "#f0fdf4", border: "#86efac" },
  vacant_dirty: { label: "Phòng trống - bẩn", icon: "🧹", color: "#f97316", bg: "#fff7ed", border: "#fdba74" },
  occupied: { label: "Đang có khách", icon: "🛏️", color: "#3b82f6", bg: "#eff6ff", border: "#93c5fd" },
  cleaning: { label: "Đang dọn phòng", icon: "🔄", color: "#eab308", bg: "#fefce8", border: "#fde68a" },
  maintenance: { label: "Bảo trì", icon: "⚠️", color: "#ef4444", bg: "#fef2f2", border: "#fca5a5" },
};

const ROOM_RAW_STATUS_LABELS = {
  available: "Trống",
  occupied: "Đang có khách",
  maintenance: "Bảo trì",
};

const HOUSEKEEPING_STATUS_LABELS = {
  clean: "Sạch",
  dirty: "Bẩn",
  cleaning: "Đang dọn",
  repair: "Cần sửa chữa",
};

const BOOKING_STATUS_LABELS = {
  pending: "Chờ xác nhận",
  confirmed: "Đã xác nhận",
  checked_in: "Đã nhận phòng",
  completed: "Hoàn tất",
  cancelled: "Đã hủy",
};

const NOTIFICATION_META = {
  booking: { label: "Đặt phòng", icon: "📘", bg: "#eff6ff", border: "#93c5fd", color: "#1d4ed8" },
  housekeeping: { label: "Buồng phòng", icon: "🧹", bg: "#fff7ed", border: "#fdba74", color: "#c2410c" },
  payment: { label: "Thanh toán", icon: "💳", bg: "#fef2f2", border: "#fca5a5", color: "#b91c1c" },
  service: { label: "Dịch vụ", icon: "🛎️", bg: "#f5f3ff", border: "#c4b5fd", color: "#6d28d9" },
};

const resolveRoomViewStatus = (roomStatus, housekeepingStatus) => {
  const room = String(roomStatus || "").toLowerCase();
  const hk = String(housekeepingStatus || "clean").toLowerCase();
  if (room === "maintenance" || hk === "repair") return "maintenance";
  if (room === "occupied") return "occupied";
  if (hk === "cleaning") return "cleaning";
  if (hk === "dirty") return "vacant_dirty";
  return "vacant_clean";
};

const extractApiErrorMessage = (error, fallbackMessage) => {
  if (!error) return fallbackMessage;
  if (typeof error === "string") {
    return error.includes("<!DOCTYPE html>")
      ? `${fallbackMessage}. Máy chủ vừa trả về trang lỗi HTML, vui lòng thử lại.`
      : error;
  }
  if (error.detail) return String(error.detail);
  if (error.message) {
    const message = String(error.message);
    return message.includes("<!DOCTYPE html>")
      ? `${fallbackMessage}. Máy chủ vừa trả về trang lỗi HTML, vui lòng thử lại.`
      : message;
  }
  if (Array.isArray(error.status) && error.status.length > 0) return String(error.status[0]);
  if (typeof error.status === "string") return error.status;
  const firstKey = Object.keys(error)[0];
  if (firstKey) {
    const value = error[firstKey];
    if (Array.isArray(value) && value.length > 0) return String(value[0]);
    if (typeof value === "string") return value;
  }
  return fallbackMessage;
};

const StaffDashboard = () => {
  const { authenticated } = useAuth();
  const router = useRouter();
  const [tab, setTab] = useState("Đặt phòng hôm nay");

  // Bookings
  const [bookings, setBookings] = useState([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [bookingError, setBookingError] = useState(null);
  const [bookingActionLoading, setBookingActionLoading] = useState({});
  const [bookingStatusFilter, setBookingStatusFilter] = useState("");
  const [bookingQuery, setBookingQuery] = useState("");
  const [bookingDateFrom, setBookingDateFrom] = useState("");
  const [bookingDateTo, setBookingDateTo] = useState("");
  const [showAllTodayCheckins, setShowAllTodayCheckins] = useState(false);
  const [showAllTodayCheckouts, setShowAllTodayCheckouts] = useState(false);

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
  const [selectedRoomId, setSelectedRoomId] = useState(null);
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
  const [guestClusters, setGuestClusters] = useState({});
  const [customerQuery, setCustomerQuery] = useState("");
  const [customerClusterFilter, setCustomerClusterFilter] = useState("");
  const [paymentQuery, setPaymentQuery] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("");
  const [paymentDateFrom, setPaymentDateFrom] = useState("");
  const [paymentDateTo, setPaymentDateTo] = useState("");
  const [selectedPaymentRecordId, setSelectedPaymentRecordId] = useState(null);
  const [serviceQuery, setServiceQuery] = useState("");
  const [serviceTypeFilter, setServiceTypeFilter] = useState("");
  const [serviceStatusFilter, setServiceStatusFilter] = useState("");
  const [serviceCatalog, setServiceCatalog] = useState([]);
  const [serviceCatalogError, setServiceCatalogError] = useState(null);
  const [notificationTypeFilter, setNotificationTypeFilter] = useState("");
  const [notificationReadFilter, setNotificationReadFilter] = useState("all");
  const [notificationReadMap, setNotificationReadMap] = useState({});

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

  const inHouseGuests = useMemo(() => {
    const activeStatuses = new Set(["confirmed", "checked_in"]);
    return bookings.filter((b) => {
      const status = String(b.status || "").toLowerCase();
      if (!activeStatuses.has(status)) return false;
      const checkIn = toDateKey(b.check_in_date);
      const checkOut = toDateKey(b.check_out_date);
      if (!checkIn || !checkOut || !todayKey) return false;
      return todayKey >= checkIn && todayKey < checkOut;
    });
  }, [bookings, todayKey]);

  const todayBookingStats = useMemo(() => {
    const todayBookings = bookings.filter(
      (b) => toDateKey(b.check_in_date) === todayKey || toDateKey(b.check_out_date) === todayKey
    );
    const pendingCount = todayBookings.filter((b) => b.status === "pending").length;
    return {
      totalTodayBookings: todayBookings.length,
      todayCheckins: todayCheckins.length,
      todayCheckouts: todayCheckouts.length,
      inHouse: inHouseGuests.length,
      pending: pendingCount,
    };
  }, [bookings, todayKey, todayCheckins.length, todayCheckouts.length, inHouseGuests.length]);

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
    const roomMap = {};
    roomItems.forEach((ri) => {
      const key = String(ri.room_id || ri.id || "");
      if (!key) return;
      roomMap[key] = ri.room_number || key;
    });

    todayCheckins.forEach((b) => {
      const bookingId = b.booking_id || b.id;
      items.push({
        id: `booking-checkin-${bookingId}`,
        type: "booking",
        status: "unread",
        text: `Khách ${b.guest_full_name || "không rõ"} đến nhận phòng hôm nay.`,
        created_at: b.created_at || b.check_in_date || new Date().toISOString(),
        action_label: "Nhận phòng",
        action_type: "checkin",
        booking_id: bookingId,
      });
    });

    todayCheckouts.forEach((b) => {
      const bookingId = b.booking_id || b.id;
      items.push({
        id: `booking-checkout-${bookingId}`,
        type: "booking",
        status: "unread",
        text: `Khách ${b.guest_full_name || "không rõ"} trả phòng hôm nay.`,
        created_at: b.created_at || b.check_out_date || new Date().toISOString(),
        action_label: "Trả phòng",
        action_type: "checkout",
        booking_id: bookingId,
      });
    });

    roomsNeedCleaning.forEach((ri) => {
      const roomId = ri.room_id || ri.id;
      items.push({
        id: `housekeeping-dirty-${roomId}`,
        type: "housekeeping",
        status: "unread",
        text: `Phòng ${ri.room_number || roomId} cần dọn phòng.`,
        created_at: ri.updated_at || new Date().toISOString(),
        action_label: "Mở buồng phòng",
        action_type: "go_housekeeping",
        room_id: roomId,
      });
    });

    const unpaidCandidates = bookings.filter((b) => {
      const bookingId = b.booking_id || b.id;
      return !paymentStatus[bookingId] && ["confirmed", "checked_in", "completed"].includes(String(b.status || "").toLowerCase());
    });
    unpaidCandidates.slice(0, 20).forEach((b) => {
      const bookingId = b.booking_id || b.id;
      const roomNumber = roomMap[String(b.room_id || b.room?.room_id || b.room?.id || "")] || "--";
      items.push({
        id: `payment-unpaid-${bookingId}`,
        type: "payment",
        status: "unread",
        text: `Booking #${bookingId} (phòng ${roomNumber}) chưa thanh toán hóa đơn.`,
        created_at: b.check_out_date || b.created_at || new Date().toISOString(),
        action_label: "Mở thanh toán",
        action_type: "go_payment",
        booking_id: bookingId,
      });
    });

    bookings
      .filter((b) => String(b.special_request || "").trim().length > 0)
      .slice(0, 20)
      .forEach((b) => {
        const bookingId = b.booking_id || b.id;
        items.push({
          id: `service-request-${bookingId}`,
          type: "service",
          status: "unread",
          text: `Khách ${b.guest_full_name || bookingId} có yêu cầu dịch vụ: ${String(b.special_request).slice(0, 80)}.`,
          created_at: b.created_at || new Date().toISOString(),
          action_label: "Mở dịch vụ",
          action_type: "go_service",
          booking_id: bookingId,
        });
      });

    return items.sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime());
  }, [bookings, roomsNeedCleaning, todayCheckins, todayCheckouts, roomItems, paymentStatus]);

  const filteredNotifications = useMemo(() => {
    return notifications.filter((n) => {
      const isRead = !!notificationReadMap[n.id];
      if (notificationTypeFilter && n.type !== notificationTypeFilter) return false;
      if (notificationReadFilter === "read" && !isRead) return false;
      if (notificationReadFilter === "unread" && isRead) return false;
      return true;
    });
  }, [notifications, notificationReadMap, notificationTypeFilter, notificationReadFilter]);

  const unreadNotificationCount = useMemo(
    () => notifications.filter((n) => !notificationReadMap[n.id]).length,
    [notifications, notificationReadMap]
  );

  // Fetchers
  const fetchGuestClusters = async (bookingRows = []) => {
    const latestBookingIds = extractLatestCustomerBookingIds(bookingRows);
    if (!latestBookingIds.length) {
      setGuestClusters({});
      return;
    }
    const res = await listGuestClusterInsights(latestBookingIds);
    if (res.success) {
      setGuestClusters(res.data?.by_booking_id || {});
    } else {
      setGuestClusters({});
    }
  };

  const fetchBookings = async () => {
    setBookingsLoading(true);
    const res = await getBookings();
    if (res.success) {
      const data = Array.isArray(res.data) ? res.data : res.data.results || [];
      setBookings(data);
      await fetchGuestClusters(data);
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
        const matchedCatalog = serviceCatalog.find((svc) => svc.service_type === row.service_type);
        historyMap[bookingId].push({
          service_id: matchedCatalog?.service_id || `SVC-${String(row.service_type || "other").toUpperCase()}`,
          service_name: matchedCatalog?.service_name || SERVICE_LABELS[row.service_type] || "Dịch vụ",
          type: row.service_type,
          quantity: Number(row.qty || 1) || 1,
          unit_price: Number(row.amount || 0),
          amount: row.amount,
          note: row.note,
          status: "completed",
          createdAt: row.created_at,
        });
      });
      setServiceHistory(historyMap);
    }
  };

  const fetchServiceCatalog = async () => {
    const res = await listAddons();
    if (res.success) {
      const rows = Array.isArray(res.data) ? res.data : res.data.results || [];
      const mapped = rows.map((item) => ({
        service_id: String(item.id ?? item.service_id ?? ""),
        service_type: String(item.type || "other").toLowerCase(),
        service_name: item.name || `Dịch vụ #${item.id}`,
        price: Number(item.price || 0),
        currency: item.currency || "VND",
      }));
      setServiceCatalog(mapped);
      setServiceCatalogError(null);
    } else {
      setServiceCatalog([]);
      setServiceCatalogError(res.error);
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
    fetchServiceCatalog();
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
    const previousBooking = bookings.find((item) => String(item.booking_id || item.id) === String(bookingId));
    if (!previousBooking) return;

    const nextStatus = String(status || "").toLowerCase();
    const patchLocalRoomStatus = (bookingRecord, targetStatus) => {
      const roomId = bookingRecord?.room_id || bookingRecord?.room?.room_id || bookingRecord?.room?.id;
      if (!roomId) return;

      let nextRoomStatus = null;
      if (targetStatus === "cancelled") nextRoomStatus = "available";
      if (["pending", "confirmed", "checked_in"].includes(targetStatus)) nextRoomStatus = "occupied";
      if (!nextRoomStatus) return;

      setRoomItems((prev) =>
        prev.map((room) =>
          String(room.room_id || room.id) === String(roomId)
            ? { ...room, status: nextRoomStatus }
            : room
        )
      );
    };

    setBookingActionLoading((prev) => ({ ...prev, [bookingId]: true }));
    setBookings((prev) =>
      prev.map((item) =>
        String(item.booking_id || item.id) === String(bookingId)
          ? { ...item, status: nextStatus }
          : item
      )
    );
    patchLocalRoomStatus(previousBooking, nextStatus);

    const res = await updateBooking(bookingId, { status });
    if (res.success) {
      const updatedBooking = res.data || { ...previousBooking, status: nextStatus };
      setBookings((prev) =>
        prev.map((item) =>
          String(item.booking_id || item.id) === String(bookingId)
            ? { ...item, ...updatedBooking }
            : item
        )
      );
      patchLocalRoomStatus(updatedBooking, String(updatedBooking.status || nextStatus).toLowerCase());
    } else {
      setBookings((prev) =>
        prev.map((item) =>
          String(item.booking_id || item.id) === String(bookingId)
            ? previousBooking
            : item
        )
      );
      patchLocalRoomStatus(previousBooking, String(previousBooking.status || "").toLowerCase());
      alert(extractApiErrorMessage(res.error, "Cập nhật đặt phòng thất bại"));
    }
    setBookingActionLoading((prev) => ({ ...prev, [bookingId]: false }));
  };

  const handleTodayCheckInAction = async (booking) => {
    const bookingId = booking?.booking_id || booking?.id;
    if (!bookingId) return;
    const current = String(booking?.status || "").toLowerCase();
    if (current === "pending") {
      await setBookingStatus(bookingId, "confirmed");
      return;
    }
    if (current === "confirmed") {
      await setBookingStatus(bookingId, "checked_in");
      return;
    }
    if (current === "checked_in") return;
    await setBookingStatus(bookingId, "confirmed");
  };

  const handleTodayCheckoutAction = async (booking) => {
    const bookingId = booking?.booking_id || booking?.id;
    if (!bookingId) return;
    const current = String(booking?.status || "").toLowerCase();
    if (current === "pending") {
      await setBookingStatus(bookingId, "confirmed");
      return;
    }
    await setBookingStatus(bookingId, "completed");
  };

  const updateRoomStatus = async (roomId, status) => {
    const res = await updateRoomItem(roomId, { status });
    if (res.success) {
      await fetchRoomItems();
    } else {
      alert(extractApiErrorMessage(res.error, "Cập nhật trạng thái phòng thất bại"));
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
      alert(extractApiErrorMessage(res.error, "Cập nhật buồng phòng thất bại"));
      return false;
    }
    alert(
      `Đã cập nhật buồng phòng thành công.\nPhòng: ${roomId}\nTrạng thái: ${
        HOUSEKEEPING_STATUS_LABELS[nextStatus] || nextStatus
      }`
    );
    return true;
  };

  const applyHousekeepingStatus = async (roomId, nextStatus, nextNote) => {
    setHousekeepingStatus((prev) => ({ ...prev, [roomId]: nextStatus }));
    await saveHousekeeping(roomId, nextStatus, nextNote || housekeepingNotes[roomId] || "");
  };

  const handleRoomQuickAction = async (roomItem, action) => {
    if (!roomItem) return;
    const roomId = roomItem.roomId || roomItem.room_id || roomItem.id;
    if (!roomId) return;
    if (action === "start_cleaning") {
      await applyHousekeepingStatus(roomId, "cleaning");
      return;
    }
    if (action === "mark_clean") {
      await applyHousekeepingStatus(roomId, "clean");
      if (String(roomItem.status || "").toLowerCase() !== "occupied") {
        await updateRoomStatus(roomId, "available");
      }
      return;
    }
    if (action === "report_issue") {
      await applyHousekeepingStatus(roomId, "repair");
      await updateRoomStatus(roomId, "maintenance");
    }
  };

  const markPaid = async (bookingId) => {
    const draft = paymentDraft[bookingId] || {};
    const booking = bookings.find((b) => String(b.booking_id || b.id) === String(bookingId));
    const fallbackAmount = Number(booking?.total_price || 0) || 0;
    const amount = Number(draft.amount || fallbackAmount) || 0;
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
    const selectedServiceId = draft.service_id || "";
    const serviceDef = serviceCatalog.find((svc) => svc.service_id === selectedServiceId);
    const type = serviceDef?.service_type || draft.type || "";
    const qty = Math.max(1, Number(draft.quantity || 1) || 1);
    const unitPrice = Number(draft.unit_price ?? serviceDef?.price ?? draft.amount ?? 0) || 0;
    const amount = unitPrice * qty;
    if (!type || amount <= 0) {
      alert("Vui lòng chọn dịch vụ, số lượng và chi phí hợp lệ.");
      return;
    }
    const res = await createServiceCharge({
      booking_id: bookingId,
      service_type: type,
      amount,
      note: draft.note || `SL:${qty}`,
    });
    if (res.success) {
      const nextItem = {
        service_id: serviceDef?.service_id || `SVC-${String(type || "other").toUpperCase()}`,
        service_name: serviceDef?.service_name || SERVICE_LABELS[type] || "Dịch vụ",
        type,
        quantity: qty,
        unit_price: unitPrice,
        amount,
        note: draft.note || "",
        status: "completed",
        createdAt: res.data?.created_at || new Date().toISOString(),
      };
      setServiceHistory((prev) => {
        const list = prev[bookingId] || [];
        return { ...prev, [bookingId]: [...list, nextItem] };
      });
      setServiceDraft((prev) => ({ ...prev, [bookingId]: { service_id: "", type: "", quantity: 1, unit_price: "", amount: "", note: "" } }));
      fetchBookings();
    } else {
      alert(extractApiErrorMessage(res.error, "Thêm dịch vụ thất bại"));
    }
  };

  const openAddServiceForBooking = (booking) => {
    const bookingId = booking?.booking_id || booking?.id;
    if (!bookingId) return;
    setServiceQuery(String(bookingId));
    setTab("Dịch vụ");
  };

  const extendStay = async (booking) => {
    const bookingId = booking?.booking_id || booking?.id;
    if (!bookingId) return;
    const currentCheckout = booking?.check_out_date || "";
    const nextCheckout = window.prompt("Nhập ngày trả phòng mới (YYYY-MM-DD)", currentCheckout);
    if (!nextCheckout || nextCheckout === currentCheckout) return;
    const res = await updateBooking(bookingId, { check_out_date: nextCheckout });
    if (res.success) {
      await fetchBookings();
    } else {
      alert(extractApiErrorMessage(res.error, "Gia hạn lưu trú thất bại"));
    }
  };

  const markNotificationRead = (notificationId, read = true) => {
    setNotificationReadMap((prev) => ({ ...prev, [notificationId]: read }));
  };

  const handleNotificationAction = async (notification) => {
    if (!notification) return;
    const bookingId = notification.booking_id;
    if (notification.action_type === "checkin" && bookingId) {
      const booking = bookings.find((b) => String(b.booking_id || b.id) === String(bookingId));
      await handleTodayCheckInAction(booking);
      markNotificationRead(notification.id, true);
      return;
    }
    if (notification.action_type === "checkout" && bookingId) {
      const booking = bookings.find((b) => String(b.booking_id || b.id) === String(bookingId));
      await handleTodayCheckoutAction(booking);
      markNotificationRead(notification.id, true);
      return;
    }
    if (notification.action_type === "go_housekeeping") {
      setTab("Buồng phòng");
      if (notification.room_id) setSelectedRoomId(notification.room_id);
      markNotificationRead(notification.id, true);
      return;
    }
    if (notification.action_type === "go_payment") {
      setTab("Thanh toán");
      setPaymentFilter("unpaid");
      if (bookingId) setPaymentQuery(String(bookingId));
      markNotificationRead(notification.id, true);
      return;
    }
    if (notification.action_type === "go_service") {
      setTab("Dịch vụ");
      if (bookingId) setServiceQuery(String(bookingId));
      markNotificationRead(notification.id, true);
    }
  };

  const filteredBookings = useMemo(() => {
    const query = bookingQuery.trim().toLowerCase();
    const filtered = bookings.filter((b) => {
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
          String(b.booking_id || b.id || ""),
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
  }, [bookings, bookingStatusFilter, bookingQuery, bookingDateFrom, bookingDateTo]);

  const roomViewItems = useMemo(() => {
    const occupiedStatuses = new Set(["confirmed", "checked_in"]);
    const occupiedRoomIdsOnSelectedDate = new Set(
      bookings
        .filter((b) => occupiedStatuses.has(String(b.status || "").toLowerCase()))
        .filter((b) => {
          const checkIn = toDateKey(b.check_in_date);
          const checkOut = toDateKey(b.check_out_date);
          if (!checkIn || !checkOut || !roomAvailabilityDate) return false;
          return roomAvailabilityDate >= checkIn && roomAvailabilityDate < checkOut;
        })
        .map((b) => String(b.room_id || b.room?.room_id || b.room?.id || ""))
        .filter(Boolean)
    );
    const occupiedRoomIdsToday = new Set(
      inHouseGuests
        .map((b) => String(b.room_id || b.room?.room_id || b.room?.id || ""))
        .filter(Boolean)
    );

    return roomItems.map((ri) => {
      const roomId = ri.room_id || ri.id;
      const hkStatus = housekeepingStatus[roomId] || "clean";
      const isOccupiedToday = occupiedRoomIdsToday.has(String(roomId));
      const isOccupiedOnDate = occupiedRoomIdsOnSelectedDate.has(String(roomId));
      const effectiveRoomStatus =
        String(ri.status || "").toLowerCase() === "maintenance"
          ? "maintenance"
          : isOccupiedToday
          ? "occupied"
          : "available";
      const viewStatus = resolveRoomViewStatus(effectiveRoomStatus, hkStatus);
      return {
        ...ri,
        roomId,
        hkStatus,
        viewStatus,
        isOccupiedToday,
        isOccupiedOnDate,
      };
    });
  }, [roomItems, bookings, housekeepingStatus, roomAvailabilityDate, inHouseGuests]);

  const filteredRoomItems = useMemo(() => {
    const applyAvailabilityOnlyFilter =
      showOnlyAvailableOnDate &&
      roomAvailabilityDate &&
      roomStatusFilter !== "occupied";

    return roomViewItems
      .filter((ri) => {
        if (roomStatusFilter && ri.viewStatus !== roomStatusFilter) return false;
        const typeId = ri.room_type_id || ri.room_type?.room_type_id || ri.room_type?.id;
        if (roomTypeFilter && String(typeId) !== String(roomTypeFilter)) return false;
        if (roomFloorFilter && String(ri.floor || "") !== String(roomFloorFilter)) return false;
        if (housekeepingFilter && ri.hkStatus !== housekeepingFilter) return false;
        if (applyAvailabilityOnlyFilter && ri.isOccupiedOnDate) return false;
        return true;
      })
      .sort((a, b) => String(a.room_number || "").localeCompare(String(b.room_number || "")));
  }, [
    roomViewItems,
    roomStatusFilter,
    roomTypeFilter,
    roomFloorFilter,
    housekeepingFilter,
    showOnlyAvailableOnDate,
    roomAvailabilityDate,
    roomStatusFilter,
  ]);

  const roomStatusKpis = useMemo(() => {
    const keys = ["vacant_clean", "vacant_dirty", "occupied", "cleaning", "maintenance"];
    const base = Object.fromEntries(keys.map((k) => [k, 0]));
    roomViewItems.forEach((ri) => {
      base[ri.viewStatus] = (base[ri.viewStatus] || 0) + 1;
    });
    return keys.map((key) => ({ key, value: base[key] || 0, ...ROOM_VIEW_META[key] }));
  }, [roomViewItems]);

  const roomCleaningQueue = useMemo(() => {
    const rank = { vacant_dirty: 1, cleaning: 2, maintenance: 3 };
    return roomViewItems
      .filter((ri) => ["vacant_dirty", "cleaning", "maintenance"].includes(ri.viewStatus))
      .sort((a, b) => {
        const pa = rank[a.viewStatus] || 99;
        const pb = rank[b.viewStatus] || 99;
        if (pa !== pb) return pa - pb;
        return String(a.room_number || "").localeCompare(String(b.room_number || ""));
      });
  }, [roomViewItems]);

  const selectedRoomDetail = useMemo(() => {
    if (!selectedRoomId) return null;
    return roomViewItems.find((ri) => String(ri.roomId) === String(selectedRoomId)) || null;
  }, [roomViewItems, selectedRoomId]);

  const customerUsers = useMemo(() => {
    const revenueStatuses = new Set(["confirmed", "checked_in", "completed"]);
    const map = new Map();
    bookings
      .forEach((b) => {
        const identity = getCustomerIdentity(b);
        const key = String(identity.customer_key);
        if (!map.has(key)) {
          map.set(key, {
            customer_key: identity.customer_key,
            customer_code: identity.customer_code,
            user_id: identity.user_id,
            guest_full_name: b.guest_full_name || "",
            guest_email: b.guest_email || "",
            guest_phone: b.guest_phone || "",
            booking_count: 0,
            total_revenue: 0,
            last_booking: b,
          });
        }
        const entry = map.get(key);
        entry.booking_count += 1;
        if (revenueStatuses.has(String(b.status || "").toLowerCase())) {
          entry.total_revenue += Number(b.total_price || 0);
        }
        const currentTime = new Date(
          b.created_at || b.createdAt || b.check_in_date || 0
        ).getTime();
        const lastTime = new Date(
          entry.last_booking?.created_at ||
            entry.last_booking?.createdAt ||
            entry.last_booking?.check_in_date ||
            0
        ).getTime();
        if (currentTime >= lastTime) {
          entry.last_booking = b;
          entry.customer_code = identity.customer_code || entry.customer_code;
          entry.user_id = identity.user_id || entry.user_id;
          entry.guest_full_name = b.guest_full_name || entry.guest_full_name;
          entry.guest_email = b.guest_email || entry.guest_email;
          entry.guest_phone = b.guest_phone || entry.guest_phone;
        }
      });
    return Array.from(map.values())
      .map((entry) => {
        const lastBookingId = entry.last_booking?.booking_id || entry.last_booking?.id;
        const idInfo = guestInfo[lastBookingId] || {};
        const clusterInfo =
          guestClusters[String(lastBookingId)] ||
          guestClusters[lastBookingId] ||
          buildFallbackClusterInsight(entry.last_booking);
        return {
          ...entry,
          cluster_id: clusterInfo.cluster_id,
          cluster_key: clusterInfo.cluster_key,
          cluster_name: clusterInfo.cluster_name || clusterInfo.cluster_label,
          cluster_label: clusterInfo.cluster_label,
          cluster_description: clusterInfo.cluster_description,
          cluster_source: clusterInfo.cluster_source,
          recommendations: clusterInfo.recommendations || [],
          reasons: clusterInfo.reasons || [],
          insights: clusterInfo.insights || [],
          top_addons: clusterInfo.top_addons || [],
          id_number: idInfo.id_number || "",
        };
      })
      .sort((a, b) => {
        const ta = new Date(
          a.last_booking?.created_at || a.last_booking?.createdAt || a.last_booking?.check_in_date || 0
        ).getTime();
        const tb = new Date(
          b.last_booking?.created_at || b.last_booking?.createdAt || b.last_booking?.check_in_date || 0
        ).getTime();
        if (tb !== ta) return tb - ta;
        return String(b.customer_key || "").localeCompare(String(a.customer_key || ""));
      });
  }, [bookings, guestInfo, guestClusters]);

  const filteredCustomerUsers = useMemo(() => {
    const query = customerQuery.trim().toLowerCase();
    return customerUsers.filter((u) => {
      if (customerClusterFilter && u.cluster_key !== customerClusterFilter) return false;
      if (!query) return true;
      const haystack = [
        u.guest_full_name,
        u.guest_email,
        u.guest_phone,
        u.id_number,
        String(u.user_id),
        String(u.customer_code || ""),
        u.last_booking?.room_type?.name,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [customerUsers, customerQuery, customerClusterFilter]);

  const customerClusterOptions = useMemo(() => {
    const optionMap = new Map();
    customerUsers.forEach((user) => {
      if (!user.cluster_key) return;
      optionMap.set(user.cluster_key, user.cluster_name || user.cluster_label || user.cluster_key);
    });
    return Array.from(optionMap.entries());
  }, [customerUsers]);

  const roomNumberById = useMemo(() => {
    const map = {};
    roomItems.forEach((ri) => {
      const key = String(ri.room_id || ri.id || "");
      if (!key) return;
      map[key] = ri.room_number || key;
    });
    return map;
  }, [roomItems]);

  const paymentRecords = useMemo(() => {
    return bookings.map((b) => {
      const id = b.booking_id || b.id;
      const serviceCharge = (serviceHistory[id] || []).reduce(
        (sum, item) => sum + (Number(item.amount) || 0),
        0
      );
      const totalAmount = Number(b.total_price || 0);
      const roomCharge = Math.max(totalAmount - serviceCharge, 0);
      const draft = paymentDraft[id] || {};
      const paymentMethod = draft.method || "cash";
      const paid = !!paymentStatus[id];
      const roomNumber =
        roomNumberById[String(b.room_id || b.room?.room_id || b.room?.id || "")] || "--";
      return {
        booking: b,
        payment_reference: `PAY-${id}`,
        booking_id: id,
        customer_name: b.guest_full_name || b.guest_email || "Khách",
        room_number: roomNumber,
        room_charge: roomCharge,
        service_charge: serviceCharge,
        total_amount: totalAmount,
        payment_status: paid ? "paid" : "unpaid",
        payment_method: paymentMethod,
        payment_date: b.check_out_date || b.created_at || b.createdAt || "",
      };
    });
  }, [bookings, paymentStatus, paymentDraft, serviceHistory, roomNumberById]);

  const filteredPaymentRecords = useMemo(() => {
    const query = paymentQuery.trim().toLowerCase();
    const filtered = paymentRecords.filter((record) => {
      if (paymentFilter === "paid" && record.payment_status !== "paid") return false;
      if (paymentFilter === "unpaid" && record.payment_status !== "unpaid") return false;
      const dateKey = toDateKey(record.payment_date);
      if (paymentDateFrom && dateKey && dateKey < paymentDateFrom) return false;
      if (paymentDateTo && dateKey && dateKey > paymentDateTo) return false;
      if (!query) return true;
      const haystack = [
        record.payment_reference,
        record.customer_name,
        record.room_number,
        record.booking?.guest_email,
        String(record.booking_id),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
    return [...filtered].sort((a, b) => Number(b.booking_id || 0) - Number(a.booking_id || 0));
  }, [paymentRecords, paymentQuery, paymentFilter, paymentDateFrom, paymentDateTo]);

  const inHouseServiceBookings = useMemo(() => {
    const activeStatuses = new Set(["confirmed", "checked_in"]);
    return bookings.filter((b) => {
      const status = String(b.status || "").toLowerCase();
      if (!activeStatuses.has(status)) return false;
      const checkIn = toDateKey(b.check_in_date);
      const checkOut = toDateKey(b.check_out_date);
      if (!checkIn || !checkOut || !todayKey) return false;
      return todayKey >= checkIn && todayKey < checkOut;
    });
  }, [bookings, todayKey]);

  const serviceUsageRows = useMemo(() => {
    const rows = [];
    bookings.forEach((b) => {
      const bookingId = b.booking_id || b.id;
      const roomNumber = roomNumberById[String(b.room_id || b.room?.room_id || b.room?.id || "")] || "--";
      const history = serviceHistory[bookingId] || [];
      history.forEach((item, idx) => {
        const catalogByType = serviceCatalog.find((svc) => svc.service_type === item.type);
        rows.push({
          booking_id: bookingId,
          service_id: item.service_id || `${item.type || "other"}-${bookingId}-${idx + 1}`,
          service_name: item.service_name || catalogByType?.service_name || SERVICE_LABELS[item.type] || "Dịch vụ",
          price: Number(item.unit_price || item.amount || 0),
          quantity: Number(item.quantity || 1) || 1,
          total_amount: Number(item.amount || 0),
          customer_name: b.guest_full_name || b.guest_email || "Khách",
          room_number: roomNumber,
          status: item.status || "completed",
          created_at: item.createdAt || "",
        });
      });
    });
    return rows.sort((a, b) => {
      const ta = new Date(a.created_at || 0).getTime();
      const tb = new Date(b.created_at || 0).getTime();
      return tb - ta;
    });
  }, [bookings, serviceHistory, roomNumberById, serviceCatalog]);

  const filteredServiceUsageRows = useMemo(() => {
    const query = serviceQuery.trim().toLowerCase();
    return serviceUsageRows.filter((row) => {
      if (serviceTypeFilter && String(row.service_id || "").toLowerCase() !== String(serviceTypeFilter).toLowerCase()) {
        return false;
      }
      if (serviceStatusFilter && row.status !== serviceStatusFilter) return false;
      if (!query) return true;
      const haystack = [
        row.customer_name,
        row.room_number,
        row.service_name,
        row.service_id,
        String(row.booking_id),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [serviceUsageRows, serviceQuery, serviceTypeFilter, serviceStatusFilter]);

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
          Bảng điều khiển nhân viên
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
              Vui lòng đăng nhập để sử dụng bảng điều khiển nhân viên.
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
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10, marginBottom: 12 }}>
              {[
                { label: "Đặt phòng trong ngày", value: todayBookingStats.totalTodayBookings, color: "#111827", bg: "#f8fafc" },
                { label: "Nhận phòng hôm nay", value: todayBookingStats.todayCheckins, color: "#1d4ed8", bg: "#eff6ff" },
                { label: "Trả phòng hôm nay", value: todayBookingStats.todayCheckouts, color: "#047857", bg: "#ecfdf5" },
                { label: "Khách đang ở", value: todayBookingStats.inHouse, color: "#7c3aed", bg: "#f5f3ff" },
                { label: "Chờ xác nhận", value: todayBookingStats.pending, color: "#b45309", bg: "#fff7ed" },
              ].map((card) => (
                <div key={card.label} style={{ border: "1px solid #e5e7eb", borderRadius: 10, padding: 10, background: card.bg }}>
                  <div style={{ fontSize: 12, color: "#6b7280" }}>{card.label}</div>
                  <div style={{ fontSize: 22, fontWeight: 700, color: card.color }}>{card.value}</div>
                </div>
              ))}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 12, marginBottom: 12 }}>
              <div style={{ border: "1px solid #e5e7eb", borderRadius: 10, padding: 12, background: "#f8fafc" }}>
                <h3 style={{ marginTop: 0 }}>Danh sách nhận phòng hôm nay</h3>
                {todayCheckins.length === 0 ? (
                  <p>Không có khách nhận phòng hôm nay.</p>
                ) : (
                  <div style={{ display: "grid", gap: 8 }}>
                    <div
                      style={{
                        display: "grid",
                        gap: 8,
                        maxHeight: showAllTodayCheckins ? 320 : "none",
                        overflowY: showAllTodayCheckins ? "auto" : "visible",
                        paddingRight: showAllTodayCheckins ? 4 : 0,
                      }}
                    >
                    {(showAllTodayCheckins ? todayCheckins : todayCheckins.slice(0, 5)).map((b, idx) => {
                      const id = b.booking_id || b.id;
                      const roomNumber = roomNumberById[String(b.room_id || b.room?.room_id || b.room?.id || "")] || "--";
                      return (
                        <div key={`today-checkin-${id}-${idx}`} style={{ border: "1px solid #e5e7eb", borderRadius: 8, padding: 10, background: "#fff" }}>
                          <div style={{ fontWeight: 700 }}>{b.guest_full_name || "Khách"} · P.{roomNumber}</div>
                          <div style={{ fontSize: 13, color: "#4b5563" }}>{b.room_type?.name || "Phòng"} · {b.num_adults || 1} khách</div>
                          <div style={{ marginTop: 6, fontSize: 12, color: "#6b7280" }}>
                            Thông báo nhận phòng trong ngày
                          </div>
                        </div>
                      );
                    })}
                    </div>
                    {todayCheckins.length > 5 && (
                      <button
                        type="button"
                        onClick={() => setShowAllTodayCheckins((v) => !v)}
                        style={{
                          justifySelf: "start",
                          padding: "6px 10px",
                          borderRadius: 8,
                          border: "1px solid #e5e7eb",
                          background: "#fff",
                          cursor: "pointer",
                          fontSize: 13,
                        }}
                      >
                        {showAllTodayCheckins ? "Thu gọn" : `Xem hết (${todayCheckins.length})`}
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div style={{ border: "1px solid #e5e7eb", borderRadius: 10, padding: 12, background: "#f8fafc" }}>
                <h3 style={{ marginTop: 0 }}>Danh sách trả phòng hôm nay</h3>
                {todayCheckouts.length === 0 ? (
                  <p>Không có khách trả phòng hôm nay.</p>
                ) : (
                  <div style={{ display: "grid", gap: 8 }}>
                    <div
                      style={{
                        display: "grid",
                        gap: 8,
                        maxHeight: showAllTodayCheckouts ? 320 : "none",
                        overflowY: showAllTodayCheckouts ? "auto" : "visible",
                        paddingRight: showAllTodayCheckouts ? 4 : 0,
                      }}
                    >
                    {(showAllTodayCheckouts ? todayCheckouts : todayCheckouts.slice(0, 5)).map((b, idx) => {
                      const id = b.booking_id || b.id;
                      const roomNumber = roomNumberById[String(b.room_id || b.room?.room_id || b.room?.id || "")] || "--";
                      return (
                        <div key={`today-checkout-${id}-${idx}`} style={{ border: "1px solid #e5e7eb", borderRadius: 8, padding: 10, background: "#fff" }}>
                          <div style={{ fontWeight: 700 }}>{b.guest_full_name || "Khách"} · P.{roomNumber}</div>
                          <div style={{ fontSize: 13, color: "#4b5563" }}>{b.room_type?.name || "Phòng"} · {b.num_adults || 1} khách</div>
                          <div style={{ marginTop: 6, fontSize: 12, color: "#6b7280" }}>
                            Thông báo trả phòng trong ngày
                          </div>
                        </div>
                      );
                    })}
                    </div>
                    {todayCheckouts.length > 5 && (
                      <button
                        type="button"
                        onClick={() => setShowAllTodayCheckouts((v) => !v)}
                        style={{
                          justifySelf: "start",
                          padding: "6px 10px",
                          borderRadius: 8,
                          border: "1px solid #e5e7eb",
                          background: "#fff",
                          cursor: "pointer",
                          fontSize: 13,
                        }}
                      >
                        {showAllTodayCheckouts ? "Thu gọn" : `Xem hết (${todayCheckouts.length})`}
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div style={{ border: "1px solid #e5e7eb", borderRadius: 10, padding: 12, background: "#f8fafc" }}>
                <h3 style={{ marginTop: 0 }}>Khách đang ở (lưu trú)</h3>
                {inHouseGuests.length === 0 ? (
                  <p>Hiện không có khách đang ở.</p>
                ) : (
                  <div style={{ display: "grid", gap: 8 }}>
                    {inHouseGuests.slice(0, 8).map((b, idx) => {
                      const id = b.booking_id || b.id;
                      const roomNumber = roomNumberById[String(b.room_id || b.room?.room_id || b.room?.id || "")] || "--";
                      return (
                        <div key={`inhouse-${id}-${idx}`} style={{ border: "1px solid #e5e7eb", borderRadius: 8, padding: 10, background: "#fff" }}>
                          <div style={{ fontWeight: 700 }}>{b.guest_full_name || "Khách"} · P.{roomNumber}</div>
                          <div style={{ fontSize: 13, color: "#4b5563" }}>{b.check_in_date} → {b.check_out_date}</div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 8 }}>
              <input
                placeholder="Tìm theo mã booking, tên, email, SĐT, loại phòng..."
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
              {filteredBookings.map((b, idx) => {
                const isPendingBooking = String(b.status || "").toLowerCase() === "pending";
                const bookingId = b.booking_id || b.id;
                const isBookingUpdating = Boolean(bookingActionLoading[bookingId]);
                const roomNumber = roomNumberById[String(b.room_id || b.room?.room_id || b.room?.id || "")] || "--";
                return (
                <div
                  key={`booking-row-${bookingId}-${idx}`}
                  style={{
                    border: `1px solid ${isPendingBooking ? "#fecaca" : "#e5e7eb"}`,
                    borderRadius: 10,
                    padding: 10,
                    display: "grid",
                    gridTemplateColumns: "1fr auto",
                    gap: 8,
                    background: isPendingBooking ? "#fef2f2" : "#fff",
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700 }}>
                      {b.guest_full_name} — P.{roomNumber} · {b.room_type?.name || "Phòng"}
                    </div>
                    <div style={{ color: "#4b5563", fontSize: 13 }}>
                      Mã booking: #{bookingId}
                    </div>
                    <div style={{ color: "#4b5563", fontSize: 13 }}>
                      {b.check_in_date} → {b.check_out_date} · {b.num_adults} khách
                    </div>
                    <div style={{ color: "#4b5563", fontSize: 13 }}>
                      Liên hệ: {b.guest_email || "--"} · {b.guest_phone || "--"}
                    </div>
                    <div style={{ color: "#4b5563", fontSize: 13 }}>
                      Trạng thái: {BOOKING_STATUS_LABELS[b.status] || b.status}
                    </div>
                    <div style={{ color: "#1f2937", fontSize: 13, marginTop: 4 }}>
                      Ghi chú: {b.special_request || "—"}
                    </div>
                  </div>
                  <div style={{ display: "grid", gap: 6, justifyItems: "end" }}>
                    <span style={{ fontWeight: 700 }}>
                      {formatRoomPrice(b.total_price, b.currency || b.room_type?.currency || "USD")}
                    </span>
                    <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap", justifyContent: "flex-end" }}>
                      <button
                        onClick={() => handleTodayCheckInAction(b)}
                        disabled={isBookingUpdating}
                        style={{ padding: "4px 8px", borderRadius: 8, border: "1px solid #93c5fd", background: "#eff6ff", cursor: isBookingUpdating ? "not-allowed" : "pointer", fontSize: 12, opacity: isBookingUpdating ? 0.6 : 1 }}
                      >
                        Nhận phòng
                      </button>
                      <button
                        onClick={() => handleTodayCheckoutAction(b)}
                        disabled={isBookingUpdating}
                        style={{ padding: "4px 8px", borderRadius: 8, border: "1px solid #86efac", background: "#ecfdf5", cursor: isBookingUpdating ? "not-allowed" : "pointer", fontSize: 12, opacity: isBookingUpdating ? 0.6 : 1 }}
                      >
                        Trả phòng
                      </button>
                      <button
                        onClick={() => openAddServiceForBooking(b)}
                        disabled={isBookingUpdating}
                        style={{ padding: "4px 8px", borderRadius: 8, border: "1px solid #d1d5db", background: "#fff", cursor: isBookingUpdating ? "not-allowed" : "pointer", fontSize: 12, opacity: isBookingUpdating ? 0.6 : 1 }}
                      >
                        Thêm dịch vụ
                      </button>
                      <button
                        onClick={() => extendStay(b)}
                        disabled={isBookingUpdating}
                        style={{ padding: "4px 8px", borderRadius: 8, border: "1px solid #fde68a", background: "#fefce8", cursor: isBookingUpdating ? "not-allowed" : "pointer", fontSize: 12, opacity: isBookingUpdating ? 0.6 : 1 }}
                      >
                        Gia hạn lưu trú
                      </button>
                    </div>
                    <select
                      value={b.status}
                      disabled={isBookingUpdating}
                      onChange={(e) =>
                        setBookingStatus(bookingId, e.target.value)
                      }
                      style={{ padding: 6, borderRadius: 8, border: "1px solid #e5e7eb", opacity: isBookingUpdating ? 0.7 : 1 }}
                    >
                      <option value="pending">Chờ xác nhận</option>
                      <option value="confirmed">Đã xác nhận</option>
                      <option value="checked_in">Đã nhận phòng</option>
                      <option value="completed">Hoàn tất</option>
                      <option value="cancelled">Đã hủy</option>
                    </select>
                  </div>
                </div>
              );
              })}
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
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <h3 style={{ margin: 0 }}>Quản lý buồng phòng</h3>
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

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10, marginBottom: 12 }}>
              <div style={{ border: "1px solid #e5e7eb", borderRadius: 10, padding: 10, background: "#fff" }}>
                <div style={{ fontSize: 12, color: "#6b7280" }}>Tổng số phòng</div>
                <div style={{ fontSize: 22, fontWeight: 700 }}>{roomViewItems.length}</div>
              </div>
              {roomStatusKpis.map((kpi) => (
                <div
                  key={kpi.key}
                  style={{
                    border: `1px solid ${kpi.border}`,
                    borderRadius: 10,
                    padding: 10,
                    background: kpi.bg,
                  }}
                >
                  <div style={{ fontSize: 12, color: kpi.color }}>
                    {kpi.icon} {kpi.label}
                  </div>
                  <div style={{ fontSize: 22, fontWeight: 700, color: kpi.color }}>{kpi.value}</div>
                </div>
              ))}
            </div>

            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 10 }}>
              <label style={{ fontSize: 14 }}>Trạng thái:</label>
              <select
                value={roomStatusFilter}
                onChange={(e) => setRoomStatusFilter(e.target.value)}
                style={{ padding: 6, borderRadius: 8, border: "1px solid #e5e7eb" }}
              >
                <option value="">Tất cả</option>
                <option value="vacant_clean">Phòng trống - sạch</option>
                <option value="vacant_dirty">Phòng trống - bẩn</option>
                <option value="occupied">Đang có khách</option>
                <option value="cleaning">Đang dọn phòng</option>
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
              <label style={{ fontSize: 14 }}>Ngày:</label>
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
            </div>

            <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 10 }}>
              {Object.entries(ROOM_VIEW_META).map(([key, meta]) => (
                <div key={key} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, color: "#4b5563" }}>
                  <span
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: 999,
                      background: meta.color,
                      border: `1px solid ${meta.border}`,
                    }}
                  />
                  <span>{meta.icon} {meta.label}</span>
                </div>
              ))}
            </div>

            {roomItemsLoading && <p>Đang tải phòng...</p>}
            {roomItemsError && (
              <p style={{ color: "red" }}>
                {roomItemsError.message || roomItemsError.detail || String(roomItemsError)}
              </p>
            )}

            <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 12 }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
                {filteredRoomItems.map((ri) => {
                  const meta = ROOM_VIEW_META[ri.viewStatus] || ROOM_VIEW_META.vacant_clean;
                  const isSelected = String(selectedRoomId || "") === String(ri.roomId);
                  return (
                    <div
                      key={ri.roomId}
                      onClick={() => setSelectedRoomId(ri.roomId)}
                      style={{
                        border: `1px solid ${isSelected ? "#2563eb" : meta.border}`,
                        borderRadius: 10,
                        padding: 10,
                        background: meta.bg,
                        cursor: "pointer",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                        <strong>{ri.room_number || "(no number)"}</strong>
                        <span style={{ fontSize: 12, color: meta.color, fontWeight: 700 }}>
                          {meta.icon} {meta.label}
                        </span>
                      </div>
                      <div style={{ marginTop: 4, fontSize: 13, color: "#4b5563" }}>
                        {ri.room_type?.name || ri.room_type_id || "--"}
                        {ri.floor ? ` · Tầng ${ri.floor}` : ""}
                      </div>
                      {roomAvailabilityDate && (
                        <div style={{ marginTop: 6, fontSize: 12, color: ri.isOccupiedOnDate ? "#b91c1c" : "#166534" }}>
                          {ri.isOccupiedOnDate
                            ? `Đã có booking ngày ${roomAvailabilityDate}`
                            : `Trống ngày ${roomAvailabilityDate}`}
                        </div>
                      )}
                      <div style={{ display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap" }}>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRoomQuickAction(ri, "start_cleaning");
                          }}
                          style={{ padding: "4px 8px", borderRadius: 8, border: "1px solid #fde68a", background: "#fefce8", cursor: "pointer", fontSize: 12 }}
                        >
                          Bắt đầu dọn
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRoomQuickAction(ri, "mark_clean");
                          }}
                          style={{ padding: "4px 8px", borderRadius: 8, border: "1px solid #86efac", background: "#f0fdf4", cursor: "pointer", fontSize: 12 }}
                        >
                          Đánh dấu sạch
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRoomQuickAction(ri, "report_issue");
                          }}
                          style={{ padding: "4px 8px", borderRadius: 8, border: "1px solid #fca5a5", background: "#fef2f2", cursor: "pointer", fontSize: 12 }}
                        >
                          Báo sự cố
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div style={{ border: "1px solid #e5e7eb", borderRadius: 10, padding: 10, background: "#fff" }}>
                <div style={{ fontWeight: 700, marginBottom: 8 }}>Danh sách phòng cần xử lý</div>
                <div style={{ display: "grid", gap: 8, maxHeight: 420, overflow: "auto" }}>
                  {roomCleaningQueue.map((ri) => {
                    const meta = ROOM_VIEW_META[ri.viewStatus] || ROOM_VIEW_META.vacant_dirty;
                    return (
                      <div
                        key={`task-${ri.roomId}`}
                        onClick={() => setSelectedRoomId(ri.roomId)}
                        style={{
                          border: `1px solid ${meta.border}`,
                          borderRadius: 8,
                          padding: 8,
                          background: meta.bg,
                          cursor: "pointer",
                        }}
                      >
                        <div style={{ fontWeight: 700 }}>{ri.room_number}</div>
                        <div style={{ fontSize: 12, color: meta.color }}>
                          {meta.icon} {meta.label}
                        </div>
                        <div style={{ fontSize: 12, color: "#4b5563" }}>{ri.room_type?.name || "--"}</div>
                      </div>
                    );
                  })}
                  {roomCleaningQueue.length === 0 && (
                    <div style={{ fontSize: 13, color: "#6b7280" }}>Không có phòng cần xử lý.</div>
                  )}
                </div>
              </div>
            </div>

            {selectedRoomDetail && (
              <div style={{ marginTop: 12, border: "1px solid #e5e7eb", borderRadius: 10, padding: 10, background: "#fff" }}>
                <div style={{ fontWeight: 700, marginBottom: 8 }}>
                  Chi tiết phòng {selectedRoomDetail.room_number || selectedRoomDetail.roomId}
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 8 }}>
                  <div style={{ fontSize: 13, color: "#4b5563" }}>Loại phòng: {selectedRoomDetail.room_type?.name || "--"}</div>
                  <div style={{ fontSize: 13, color: "#4b5563" }}>
                    Trạng thái tổng hợp: {ROOM_VIEW_META[selectedRoomDetail.viewStatus]?.label || selectedRoomDetail.viewStatus}
                  </div>
                  <div style={{ fontSize: 13, color: "#4b5563" }}>
                    Trạng thái phòng: {ROOM_RAW_STATUS_LABELS[selectedRoomDetail.status] || selectedRoomDetail.status}
                  </div>
                  <div style={{ fontSize: 13, color: "#4b5563" }}>
                    Trạng thái buồng phòng: {HOUSEKEEPING_STATUS_LABELS[selectedRoomDetail.hkStatus] || selectedRoomDetail.hkStatus}
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 8 }}>
                  <select
                    value={selectedRoomDetail.status}
                    onChange={(e) => updateRoomStatus(selectedRoomDetail.roomId, e.target.value)}
                    style={{ padding: 6, borderRadius: 8, border: "1px solid #e5e7eb" }}
                  >
                    <option value="available">Trống</option>
                    <option value="occupied">Đang có khách</option>
                    <option value="maintenance">Bảo trì</option>
                  </select>
                  <select
                    value={selectedRoomDetail.hkStatus}
                    onChange={(e) => applyHousekeepingStatus(selectedRoomDetail.roomId, e.target.value)}
                    style={{ padding: 6, borderRadius: 8, border: "1px solid #e5e7eb" }}
                  >
                    <option value="clean">Sạch</option>
                    <option value="dirty">Bẩn</option>
                    <option value="cleaning">Đang dọn</option>
                    <option value="repair">Cần sửa chữa</option>
                  </select>
                </div>
                <textarea
                  placeholder="Ghi chú buồng phòng"
                  value={housekeepingNotes[selectedRoomDetail.roomId] || ""}
                  onChange={(e) =>
                    setHousekeepingNotes((prev) => ({
                      ...prev,
                      [selectedRoomDetail.roomId]: e.target.value,
                    }))
                  }
                  onBlur={() =>
                    saveHousekeeping(
                      selectedRoomDetail.roomId,
                      housekeepingStatus[selectedRoomDetail.roomId] || selectedRoomDetail.hkStatus || "clean",
                      housekeepingNotes[selectedRoomDetail.roomId] || ""
                    )
                  }
                  rows={2}
                  style={{
                    marginTop: 8,
                    padding: 8,
                    borderRadius: 8,
                    border: "1px solid #e5e7eb",
                    width: "100%",
                    resize: "vertical",
                  }}
                />
              </div>
            )}

            {filteredRoomItems.length === 0 && !roomItemsLoading && (
              <p style={{ marginTop: 10 }}>Không có phòng theo bộ lọc hiện tại.</p>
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
              <label style={{ fontSize: 14 }}>Nhóm hành vi:</label>
              <select
                value={customerClusterFilter}
                onChange={(e) => setCustomerClusterFilter(e.target.value)}
                style={{ padding: 6, borderRadius: 8, border: "1px solid #e5e7eb" }}
              >
                <option value="">Tất cả</option>
                {customerClusterOptions.map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 10, marginTop: 12 }}>
              {filteredCustomerUsers.map((u, idx) => {
                const lastBooking = u.last_booking || {};
                const lastBookingId = lastBooking.booking_id || lastBooking.id;
                return (
                <div
                  key={`customer-card-${u.customer_key || u.user_id || lastBookingId || idx}-${idx}`}
                  style={{
                    border: "1px solid #e5e7eb",
                    borderRadius: 10,
                    padding: 10,
                  }}
                >
                  <div style={{ fontWeight: 700 }}>
                    {u.guest_full_name || u.guest_email || `Khách ${u.customer_code || ""}`}
                  </div>
                  <div style={{ fontSize: 13, color: "#4b5563" }}>
                    Mã khách: {u.customer_code || u.user_id || "--"}
                  </div>
                  <div style={{ fontSize: 13, color: "#4b5563" }}>
                    Email liên hệ: {u.guest_email || "--"}
                  </div>
                  <div style={{ fontSize: 13, color: "#4b5563" }}>
                    SĐT: {u.guest_phone || "--"}
                  </div>
                  <div
                    style={{
                      marginTop: 10,
                      border: "1px solid #dbeafe",
                      background: "#f8fbff",
                      borderRadius: 12,
                      padding: 10,
                      display: "grid",
                      gap: 8,
                    }}
                  >
                    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                      <span
                        style={{
                          fontSize: 12,
                          fontWeight: 700,
                          color: "#1d4ed8",
                          background: "#dbeafe",
                          borderRadius: 999,
                          padding: "4px 8px",
                        }}
                      >
                        Nhóm khách hàng
                      </span>
                      <span
                        style={{
                          fontSize: 12,
                          color: "#92400e",
                          background: "#fef3c7",
                          borderRadius: 999,
                          padding: "4px 8px",
                        }}
                      >
                        {u.cluster_source === "model" ? "Phổ biến với khách tương tự" : "Dựa trên ngữ cảnh hiện tại"}
                      </span>
                    </div>
                    <div style={{ fontWeight: 700, color: "#111827" }}>
                      {u.cluster_name || u.cluster_label || "Nhóm khách tương tự"}
                    </div>
                    <div style={{ fontSize: 13, color: "#4b5563" }}>
                      {u.cluster_description || "--"}
                    </div>
                    {u.recommendations?.length ? (
                      <div style={{ display: "grid", gap: 6 }}>
                        <div style={{ fontSize: 13, fontWeight: 700, color: "#111827" }}>Dịch vụ nên gợi ý</div>
                        {u.recommendations.slice(0, 3).map((item) => (
                          <div
                            key={item.addon_id || item.name}
                            style={{
                              border: "1px solid #e5e7eb",
                              borderRadius: 10,
                              background: "#fff",
                              padding: 8,
                              display: "grid",
                              gap: 3,
                            }}
                          >
                            <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                              <strong style={{ color: "#111827", fontSize: 13 }}>{item.name}</strong>
                              <span style={{ fontSize: 12, color: "#4b5563" }}>
                                {item.price ? formatRoomPrice(item.price, item.currency || "VND") : ""}
                              </span>
                            </div>
                            <div style={{ fontSize: 12, color: "#4b5563" }}>{item.reason}</div>
                          </div>
                        ))}
                      </div>
                    ) : null}
                    {u.insights?.length ? (
                      <div style={{ display: "grid", gap: 4 }}>
                        <div style={{ fontSize: 13, fontWeight: 700, color: "#111827" }}>Insight hành vi</div>
                        {u.insights.slice(0, 3).map((insight) => (
                          <div key={insight} style={{ fontSize: 12, color: "#4b5563" }}>
                            • {insight}
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                  <div style={{ fontSize: 13, color: "#4b5563" }}>
                    CCCD/Hộ chiếu: {u.id_number || "--"}
                  </div>
                  <div style={{ fontSize: 13, color: "#4b5563" }}>
                    Số booking: {u.booking_count}
                  </div>
                  <div style={{ fontSize: 13, color: "#4b5563" }}>
                    Tổng chi tiêu: {formatRoomPrice(u.total_revenue, lastBooking.currency || lastBooking.room_type?.currency || "USD")}
                  </div>
                  <div style={{ fontSize: 13, color: "#4b5563" }}>
                    Booking gần nhất: #{lastBookingId || "--"} · {lastBooking.room_type?.name || "Phòng"} · {lastBooking.check_in_date || "--"}
                  </div>
                </div>
              );
              })}
              {filteredCustomerUsers.length === 0 && <p>Không có khách theo bộ lọc hiện tại.</p>}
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
            <h3 style={{ marginTop: 0 }}>Quản lý thanh toán</h3>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10, marginBottom: 10 }}>
              <div style={{ border: "1px solid #e5e7eb", borderRadius: 10, padding: 10, background: "#f8fafc" }}>
                <div style={{ fontSize: 12, color: "#6b7280" }}>Tổng giao dịch</div>
                <div style={{ fontSize: 22, fontWeight: 700 }}>{paymentRecords.length}</div>
              </div>
              <div style={{ border: "1px solid #86efac", borderRadius: 10, padding: 10, background: "#ecfdf5" }}>
                <div style={{ fontSize: 12, color: "#047857" }}>Đã thanh toán</div>
                <div style={{ fontSize: 22, fontWeight: 700, color: "#047857" }}>
                  {paymentRecords.filter((i) => i.payment_status === "paid").length}
                </div>
              </div>
              <div style={{ border: "1px solid #fdba74", borderRadius: 10, padding: 10, background: "#fff7ed" }}>
                <div style={{ fontSize: 12, color: "#c2410c" }}>Chưa thanh toán</div>
                <div style={{ fontSize: 22, fontWeight: 700, color: "#c2410c" }}>
                  {paymentRecords.filter((i) => i.payment_status === "unpaid").length}
                </div>
              </div>
            </div>

            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 10 }}>
              <input
                placeholder="Tìm theo mã giao dịch, khách, phòng, mã booking..."
                value={paymentQuery}
                onChange={(e) => setPaymentQuery(e.target.value)}
                style={{ padding: 6, borderRadius: 8, border: "1px solid #e5e7eb", minWidth: 240 }}
              />
              <input
                type="date"
                value={paymentDateFrom}
                onChange={(e) => setPaymentDateFrom(e.target.value)}
                style={{ padding: 6, borderRadius: 8, border: "1px solid #e5e7eb" }}
              />
              <span style={{ fontSize: 13, color: "#6b7280" }}>→</span>
              <input
                type="date"
                value={paymentDateTo}
                onChange={(e) => setPaymentDateTo(e.target.value)}
                style={{ padding: 6, borderRadius: 8, border: "1px solid #e5e7eb" }}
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
            <div style={{ overflowX: "auto", border: "1px solid #e5e7eb", borderRadius: 10 }}>
              <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 980 }}>
                <thead>
                  <tr style={{ background: "#f8fafc", textAlign: "left" }}>
                    <th style={{ padding: 10, borderBottom: "1px solid #e5e7eb" }}>Mã giao dịch</th>
                    <th style={{ padding: 10, borderBottom: "1px solid #e5e7eb" }}>Khách hàng</th>
                    <th style={{ padding: 10, borderBottom: "1px solid #e5e7eb" }}>Phòng</th>
                    <th style={{ padding: 10, borderBottom: "1px solid #e5e7eb" }}>Tiền phòng</th>
                    <th style={{ padding: 10, borderBottom: "1px solid #e5e7eb" }}>Phí dịch vụ</th>
                    <th style={{ padding: 10, borderBottom: "1px solid #e5e7eb" }}>Tổng tiền</th>
                    <th style={{ padding: 10, borderBottom: "1px solid #e5e7eb" }}>Phương thức</th>
                    <th style={{ padding: 10, borderBottom: "1px solid #e5e7eb" }}>Trạng thái</th>
                    <th style={{ padding: 10, borderBottom: "1px solid #e5e7eb" }}>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPaymentRecords.map((record) => {
                    const draft = paymentDraft[record.booking_id] || {
                      method: record.payment_method || "cash",
                      amount: record.total_amount,
                      note: "",
                    };
                    const paid = record.payment_status === "paid";
                    return (
                      <tr key={record.payment_reference} style={{ borderBottom: "1px solid #f1f5f9" }}>
                        <td style={{ padding: 10, fontWeight: 600 }}>{record.payment_reference}</td>
                        <td style={{ padding: 10 }}>{record.customer_name}</td>
                        <td style={{ padding: 10 }}>P.{record.room_number}</td>
                        <td style={{ padding: 10 }}>{formatRoomPrice(record.room_charge, record.booking?.currency || record.booking?.room_type?.currency || "USD")}</td>
                        <td style={{ padding: 10 }}>{formatRoomPrice(record.service_charge, record.booking?.currency || record.booking?.room_type?.currency || "USD")}</td>
                        <td style={{ padding: 10, fontWeight: 700 }}>{formatRoomPrice(record.total_amount, record.booking?.currency || record.booking?.room_type?.currency || "USD")}</td>
                        <td style={{ padding: 10 }}>
                          <select
                            value={draft.method || "cash"}
                            onChange={(e) =>
                              setPaymentDraft((prev) => ({
                                ...prev,
                                [record.booking_id]: { ...draft, method: e.target.value },
                              }))
                            }
                            style={{ padding: 6, borderRadius: 8, border: "1px solid #e5e7eb" }}
                          >
                            <option value="cash">Tiền mặt</option>
                            <option value="card">Thẻ</option>
                            <option value="transfer">Chuyển khoản ngân hàng</option>
                          </select>
                        </td>
                        <td style={{ padding: 10 }}>
                          <span
                            style={{
                              padding: "2px 8px",
                              borderRadius: 999,
                              border: paid ? "1px solid #86efac" : "1px solid #fdba74",
                              background: paid ? "#ecfdf5" : "#fff7ed",
                              color: paid ? "#047857" : "#c2410c",
                              fontSize: 12,
                              fontWeight: 600,
                            }}
                          >
                            {paid ? "Đã thanh toán" : "Chưa thanh toán"}
                          </span>
                        </td>
                        <td style={{ padding: 10 }}>
                          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                            <button
                              onClick={() => setSelectedPaymentRecordId(record.payment_reference)}
                              style={{ padding: "4px 8px", borderRadius: 8, border: "1px solid #e5e7eb", background: "#fff", cursor: "pointer", fontSize: 12 }}
                            >
                              Chi tiết
                            </button>
                            <button
                              onClick={() => markPaid(record.booking_id)}
                              style={{
                                padding: "4px 8px",
                                borderRadius: 8,
                                border: "1px solid #10b981",
                                background: paid ? "#d1fae5" : "#10b981",
                                color: paid ? "#065f46" : "#fff",
                                cursor: "pointer",
                                fontSize: 12,
                              }}
                            >
                              Ghi nhận
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredPaymentRecords.length === 0 && (
                    <tr>
                      <td colSpan={9} style={{ padding: 12, color: "#6b7280" }}>
                        Không có giao dịch theo bộ lọc hiện tại.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {selectedPaymentRecordId && (
              <div style={{ marginTop: 10, border: "1px solid #e5e7eb", borderRadius: 10, padding: 10, background: "#fff" }}>
                {(() => {
                  const record = filteredPaymentRecords.find((item) => item.payment_reference === selectedPaymentRecordId)
                    || paymentRecords.find((item) => item.payment_reference === selectedPaymentRecordId);
                  if (!record) return <div>Không tìm thấy giao dịch.</div>;
                  return (
                    <div style={{ display: "grid", gap: 6 }}>
                      <div style={{ fontWeight: 700 }}>Chi tiết giao dịch {record.payment_reference}</div>
                      <div style={{ fontSize: 13, color: "#4b5563" }}>Khách hàng: {record.customer_name}</div>
                      <div style={{ fontSize: 13, color: "#4b5563" }}>Phòng: P.{record.room_number} · {record.booking?.room_type?.name || "Phòng"}</div>
                      <div style={{ fontSize: 13, color: "#4b5563" }}>
                        Tiền phòng: {formatRoomPrice(record.room_charge, record.booking?.currency || record.booking?.room_type?.currency || "USD")}
                      </div>
                      <div style={{ fontSize: 13, color: "#4b5563" }}>
                        Phí dịch vụ: {formatRoomPrice(record.service_charge, record.booking?.currency || record.booking?.room_type?.currency || "USD")}
                      </div>
                      <div style={{ fontSize: 13, color: "#111827", fontWeight: 700 }}>
                        Tổng tiền: {formatRoomPrice(record.total_amount, record.booking?.currency || record.booking?.room_type?.currency || "USD")}
                      </div>
                      <div style={{ display: "flex", gap: 8 }}>
                        <button
                          onClick={() => alert("Đã gửi biên nhận thanh toán (demo).")}
                          style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid #e5e7eb", background: "#fff", cursor: "pointer" }}
                        >
                          In / gửi biên nhận
                        </button>
                        <button
                          onClick={() => setSelectedPaymentRecordId(null)}
                          style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid #e5e7eb", background: "#fff", cursor: "pointer" }}
                        >
                          Đóng chi tiết
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}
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
            <h3 style={{ marginTop: 0 }}>Quản lý dịch vụ khách sạn</h3>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: 10,
                marginBottom: 12,
              }}
            >
              <div style={{ border: "1px solid #e5e7eb", borderRadius: 10, padding: 10, background: "#f8fafc" }}>
                <div style={{ fontSize: 12, color: "#6b7280" }}>Dịch vụ trong catalog</div>
                <div style={{ fontSize: 22, fontWeight: 700 }}>{serviceCatalog.length}</div>
              </div>
              <div style={{ border: "1px solid #bfdbfe", borderRadius: 10, padding: 10, background: "#eff6ff" }}>
                <div style={{ fontSize: 12, color: "#1d4ed8" }}>Khách đang lưu trú</div>
                <div style={{ fontSize: 22, fontWeight: 700, color: "#1d4ed8" }}>{inHouseServiceBookings.length}</div>
              </div>
              <div style={{ border: "1px solid #bbf7d0", borderRadius: 10, padding: 10, background: "#ecfdf5" }}>
                <div style={{ fontSize: 12, color: "#047857" }}>Dịch vụ đã ghi nhận</div>
                <div style={{ fontSize: 22, fontWeight: 700, color: "#047857" }}>{serviceUsageRows.length}</div>
              </div>
            </div>

            <div style={{ border: "1px solid #e5e7eb", borderRadius: 10, padding: 10, marginBottom: 12 }}>
              <div style={{ fontWeight: 700, marginBottom: 8 }}>Danh sách dịch vụ khách sạn (Service Catalog)</div>
              {serviceCatalogError ? (
                <div style={{ color: "#b91c1c", fontSize: 13, marginBottom: 8 }}>
                  Không tải được danh mục dịch vụ từ database.
                </div>
              ) : null}
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 560 }}>
                  <thead>
                    <tr style={{ background: "#f8fafc", textAlign: "left" }}>
                      <th style={{ padding: 8, borderBottom: "1px solid #e5e7eb" }}>Mã DV</th>
                      <th style={{ padding: 8, borderBottom: "1px solid #e5e7eb" }}>Tên dịch vụ</th>
                      <th style={{ padding: 8, borderBottom: "1px solid #e5e7eb" }}>Loại</th>
                      <th style={{ padding: 8, borderBottom: "1px solid #e5e7eb" }}>Đơn giá</th>
                    </tr>
                  </thead>
                  <tbody>
                    {serviceCatalog.map((svc) => (
                      <tr key={svc.service_id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                        <td style={{ padding: 8, fontWeight: 600 }}>{svc.service_id}</td>
                        <td style={{ padding: 8 }}>{svc.service_name}</td>
                        <td style={{ padding: 8 }}>{SERVICE_LABELS[svc.service_type] || svc.service_type}</td>
                        <td style={{ padding: 8 }}>{formatRoomPrice(svc.price, "VND")}</td>
                      </tr>
                    ))}
                    {serviceCatalog.length === 0 && (
                      <tr>
                        <td colSpan={4} style={{ padding: 8, color: "#6b7280" }}>
                          Chưa có dữ liệu dịch vụ từ database.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div style={{ border: "1px solid #e5e7eb", borderRadius: 10, padding: 10, marginBottom: 12 }}>
              <div style={{ fontWeight: 700, marginBottom: 8 }}>Thêm dịch vụ cho khách đang lưu trú</div>
              <div style={{ display: "grid", gap: 10 }}>
                {inHouseServiceBookings.map((b) => {
                  const id = b.booking_id || b.id;
                  const roomNumber = roomNumberById[String(b.room_id || b.room?.room_id || b.room?.id || "")] || "--";
                  const draft = serviceDraft[id] || { service_id: "", type: "", quantity: 1, unit_price: "", note: "" };
                  const selectedService = serviceCatalog.find((svc) => svc.service_id === draft.service_id);
                  const unitPrice = Number(draft.unit_price || selectedService?.price || 0);
                  const quantity = Math.max(1, Number(draft.quantity || 1));
                  const total = unitPrice * quantity;
                  return (
                    <div
                      key={`service-booking-${id}`}
                      style={{
                        border: "1px solid #e5e7eb",
                        borderRadius: 10,
                        padding: 10,
                        background: "#fff",
                      }}
                    >
                      <div style={{ fontWeight: 700 }}>
                        {b.guest_full_name || b.guest_email || "Khách"} · Phòng {roomNumber} · Booking #{id}
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 2fr auto", gap: 8, marginTop: 8 }}>
                        <select
                          value={draft.service_id || ""}
                          onChange={(e) => {
                            const serviceId = e.target.value;
                            const svc = serviceCatalog.find((item) => item.service_id === serviceId);
                            setServiceDraft((prev) => ({
                              ...prev,
                              [id]: {
                                ...draft,
                                service_id: serviceId,
                                type: svc?.service_type || "",
                                unit_price: svc?.price || "",
                              },
                            }));
                          }}
                          style={{ padding: 6, borderRadius: 8, border: "1px solid #e5e7eb" }}
                        >
                          <option value="">Chọn dịch vụ</option>
                          {serviceCatalog.map((svc) => (
                            <option key={svc.service_id} value={svc.service_id}>
                              {svc.service_name}
                            </option>
                          ))}
                        </select>
                        <input
                          type="number"
                          min="1"
                          value={draft.quantity || 1}
                          onChange={(e) =>
                            setServiceDraft((prev) => ({
                              ...prev,
                              [id]: { ...draft, quantity: e.target.value },
                            }))
                          }
                          style={{ padding: 6, borderRadius: 8, border: "1px solid #e5e7eb" }}
                        />
                        <input
                          type="number"
                          value={draft.unit_price || ""}
                          onChange={(e) =>
                            setServiceDraft((prev) => ({
                              ...prev,
                              [id]: { ...draft, unit_price: e.target.value },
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
                      <div style={{ fontSize: 12, color: "#4b5563", marginTop: 6 }}>
                        Thành tiền: <strong>{formatRoomPrice(total, "VND")}</strong>
                      </div>
                    </div>
                  );
                })}
                {inHouseServiceBookings.length === 0 && (
                  <div style={{ fontSize: 13, color: "#6b7280" }}>Hiện không có khách đang lưu trú để thêm dịch vụ.</div>
                )}
              </div>
            </div>

            <div style={{ fontWeight: 700, marginBottom: 8 }}>Dịch vụ khách đã sử dụng</div>
            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 8 }}>
              <input
                placeholder="Tìm theo khách, phòng, dịch vụ, mã booking..."
                value={serviceQuery}
                onChange={(e) => setServiceQuery(e.target.value)}
                style={{ padding: 6, borderRadius: 8, border: "1px solid #e5e7eb", minWidth: 240 }}
              />
              <label style={{ fontSize: 14 }}>Dịch vụ:</label>
              <select
                value={serviceTypeFilter}
                onChange={(e) => setServiceTypeFilter(e.target.value)}
                style={{ padding: 6, borderRadius: 8, border: "1px solid #e5e7eb" }}
              >
                <option value="">Tất cả</option>
                {serviceCatalog.map((svc) => (
                  <option key={svc.service_id} value={svc.service_id}>
                    {svc.service_name}
                  </option>
                ))}
              </select>
              <label style={{ fontSize: 14 }}>Trạng thái:</label>
              <select
                value={serviceStatusFilter}
                onChange={(e) => setServiceStatusFilter(e.target.value)}
                style={{ padding: 6, borderRadius: 8, border: "1px solid #e5e7eb" }}
              >
                <option value="">Tất cả</option>
                <option value="completed">Đã ghi nhận</option>
              </select>
            </div>
            <div style={{ overflowX: "auto", border: "1px solid #e5e7eb", borderRadius: 10 }}>
              <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 900 }}>
                <thead>
                  <tr style={{ background: "#f8fafc", textAlign: "left" }}>
                    <th style={{ padding: 8, borderBottom: "1px solid #e5e7eb" }}>Mã DV</th>
                    <th style={{ padding: 8, borderBottom: "1px solid #e5e7eb" }}>Tên dịch vụ</th>
                    <th style={{ padding: 8, borderBottom: "1px solid #e5e7eb" }}>Đơn giá</th>
                    <th style={{ padding: 8, borderBottom: "1px solid #e5e7eb" }}>Khách hàng</th>
                    <th style={{ padding: 8, borderBottom: "1px solid #e5e7eb" }}>Phòng</th>
                    <th style={{ padding: 8, borderBottom: "1px solid #e5e7eb" }}>Số lượng</th>
                    <th style={{ padding: 8, borderBottom: "1px solid #e5e7eb" }}>Thành tiền</th>
                    <th style={{ padding: 8, borderBottom: "1px solid #e5e7eb" }}>Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredServiceUsageRows.map((row, idx) => (
                    <tr key={`${row.service_id}-${row.booking_id}-${idx}`} style={{ borderBottom: "1px solid #f1f5f9" }}>
                      <td style={{ padding: 8, fontWeight: 600 }}>{row.service_id}</td>
                      <td style={{ padding: 8 }}>{row.service_name}</td>
                      <td style={{ padding: 8 }}>{formatRoomPrice(row.price, "VND")}</td>
                      <td style={{ padding: 8 }}>{row.customer_name}</td>
                      <td style={{ padding: 8 }}>P.{row.room_number}</td>
                      <td style={{ padding: 8 }}>{row.quantity}</td>
                      <td style={{ padding: 8, fontWeight: 700 }}>{formatRoomPrice(row.total_amount, "VND")}</td>
                      <td style={{ padding: 8 }}>
                        <span
                          style={{
                            padding: "2px 8px",
                            borderRadius: 999,
                            border: "1px solid #86efac",
                            background: "#ecfdf5",
                            color: "#047857",
                            fontSize: 12,
                            fontWeight: 600,
                          }}
                        >
                          Đã ghi nhận
                        </span>
                      </td>
                    </tr>
                  ))}
                  {filteredServiceUsageRows.length === 0 && (
                    <tr>
                      <td colSpan={8} style={{ padding: 10, color: "#6b7280" }}>
                        Không có dữ liệu dịch vụ theo bộ lọc hiện tại.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Thông báo */}
        {false && tab === "Thông báo" && (
          <section
            style={{
              border: "1px solid #e5e7eb",
              borderRadius: 12,
              padding: 12,
              background: "#fff",
              boxShadow: "0 10px 30px rgba(0,0,0,0.04)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <h3 style={{ margin: 0 }}>Thông báo & nhắc việc</h3>
              <div style={{ fontSize: 13, color: "#4b5563" }}>
                Chưa đọc: <strong>{unreadNotificationCount}</strong>
              </div>
            </div>

            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 10 }}>
              <label style={{ fontSize: 14 }}>Loại:</label>
              <select
                value={notificationTypeFilter}
                onChange={(e) => setNotificationTypeFilter(e.target.value)}
                style={{ padding: 6, borderRadius: 8, border: "1px solid #e5e7eb" }}
              >
                <option value="">Tất cả</option>
                <option value="booking">Đặt phòng</option>
                <option value="housekeeping">Buồng phòng</option>
                <option value="payment">Thanh toán</option>
                <option value="service">Dịch vụ</option>
              </select>
              <label style={{ fontSize: 14 }}>Trạng thái:</label>
              <select
                value={notificationReadFilter}
                onChange={(e) => setNotificationReadFilter(e.target.value)}
                style={{ padding: 6, borderRadius: 8, border: "1px solid #e5e7eb" }}
              >
                <option value="all">Tất cả</option>
                <option value="unread">Chưa đọc</option>
                <option value="read">Đã đọc</option>
              </select>
              <button
                onClick={() => {
                  const next = {};
                  notifications.forEach((n) => {
                    next[n.id] = true;
                  });
                  setNotificationReadMap(next);
                }}
                style={{
                  padding: "6px 10px",
                  borderRadius: 8,
                  border: "1px solid #e5e7eb",
                  background: "#fff",
                  cursor: "pointer",
                }}
              >
                Đánh dấu đã đọc tất cả
              </button>
            </div>

            <div style={{ display: "grid", gap: 8 }}>
              {filteredNotifications.map((n) => {
                const meta = NOTIFICATION_META[n.type] || NOTIFICATION_META.booking;
                const isRead = !!notificationReadMap[n.id];
                return (
                  <div
                    key={n.id}
                    style={{
                      border: `1px solid ${meta.border}`,
                      borderRadius: 10,
                      padding: 10,
                      background: isRead ? "#fff" : meta.bg,
                      display: "grid",
                      gap: 6,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span
                          style={{
                            padding: "2px 8px",
                            borderRadius: 999,
                            border: `1px solid ${meta.border}`,
                            color: meta.color,
                            fontSize: 12,
                            fontWeight: 700,
                            background: "#fff",
                          }}
                        >
                          {meta.icon} {meta.label}
                        </span>
                        {!isRead ? (
                          <span style={{ fontSize: 12, color: "#dc2626", fontWeight: 700 }}>Mới</span>
                        ) : (
                          <span style={{ fontSize: 12, color: "#6b7280" }}>Đã đọc</span>
                        )}
                      </div>
                      <span style={{ fontSize: 12, color: "#6b7280" }}>
                        {new Date(n.created_at || Date.now()).toLocaleString("vi-VN")}
                      </span>
                    </div>
                    <div style={{ color: "#1f2937", fontSize: 14 }}>{n.text}</div>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <button
                        onClick={() => handleNotificationAction(n)}
                        style={{
                          padding: "4px 10px",
                          borderRadius: 8,
                          border: `1px solid ${meta.border}`,
                          background: "#fff",
                          color: meta.color,
                          cursor: "pointer",
                          fontSize: 12,
                          fontWeight: 600,
                        }}
                      >
                        {n.action_label || "Xử lý"}
                      </button>
                      <button
                        onClick={() => markNotificationRead(n.id, !isRead)}
                        style={{
                          padding: "4px 10px",
                          borderRadius: 8,
                          border: "1px solid #e5e7eb",
                          background: "#fff",
                          cursor: "pointer",
                          fontSize: 12,
                        }}
                      >
                        {isRead ? "Đánh dấu chưa đọc" : "Đánh dấu đã đọc"}
                      </button>
                    </div>
                  </div>
                );
              })}
              {filteredNotifications.length === 0 && <p>Không có thông báo theo bộ lọc hiện tại.</p>}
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

