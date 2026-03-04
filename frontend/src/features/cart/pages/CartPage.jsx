"use client";
import React, { useEffect, useMemo, useState } from "react";
import Navbar from "../../../shared/components/layout/Navbar";
import Footer from "../../../shared/components/layout/Footer";
import { cancelBooking, getMyBookings } from "../../../lib/api/bookings";
import { useAuth } from "../../../lib/hooks/useAuth";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatRoomPrice, formatVnd } from "../../../lib/utils/pricing";
import { translateAmenityLabel } from "../../../lib/utils/amenityI18n";

const CartPage = () => {
  const { authenticated } = useAuth();
  const router = useRouter();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [loadingId, setLoadingId] = useState(null);

  const fetchBookings = async () => {
    if (!authenticated) return;
    setLoading(true);
    const res = await getMyBookings();
    if (res.success) {
      const data = Array.isArray(res.data) ? res.data : res.data?.results || [];
      setBookings(data);
      setError(null);
    } else {
      setError(res.error);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchBookings();
  }, [authenticated]);

  const parseAmenities = (specialRequest) => {
    const raw = String(specialRequest || "");
    if (!raw) return [];
    const cleaned = raw
      .replace(/^Amenities requested:\s*/i, "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => s.replace(/\s*\(\d[\d.,]*\s*đ\)\s*$/i, "").trim());
    return cleaned.map((name) => translateAmenityLabel(name));
  };

  const getAmenitySurchargeVnd = (specialRequest) => {
    const raw = String(specialRequest || "");
    if (!raw) return 0;
    const matches = raw.match(/\(([\d.,\s]+)\s*(?:đ|vnd)\)/gi) || [];
    return matches.reduce((sum, token) => {
      const numeric = String(token).replace(/[^\d]/g, "");
      const value = Number(numeric || 0);
      return sum + (Number.isNaN(value) ? 0 : value);
    }, 0);
  };

  const visibleBookings = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return bookings
      .filter((booking) => {
        const status = String(booking.status || "").toLowerCase();
        if (["checked_in", "completed", "cancelled"].includes(status)) {
          return false;
        }

        const checkInDate = new Date(booking.check_in_date);
        if (Number.isNaN(checkInDate.getTime())) {
          return false;
        }
        checkInDate.setHours(0, 0, 0, 0);
        return checkInDate > today;
      })
      .sort((a, b) => {
        const createdA = new Date(a.created_at || 0).getTime();
        const createdB = new Date(b.created_at || 0).getTime();
        if (createdA !== createdB) {
          return createdB - createdA;
        }
        return Number(b.booking_id || b.id || 0) - Number(a.booking_id || a.id || 0);
      });
  }, [bookings]);

  const handleCancelBooking = async (booking) => {
    const bookingId = booking.booking_id || booking.id;
    if (!bookingId) return;
    const canCancel = !["checked_in", "completed", "cancelled"].includes(String(booking.status || "").toLowerCase());
    if (!canCancel) {
      alert("Đơn này không thể hủy ở trạng thái hiện tại.");
      return;
    }
    const key = bookingId;
    setLoadingId(key);
    const res = await cancelBooking(bookingId);
    if (res.success) {
      await fetchBookings();
    } else {
      alert(res.error?.message || res.error?.detail || "Hủy đặt phòng thất bại");
    }
    setLoadingId(null);
  };

  const openBookingDetail = (booking) => {
    const bookingId = booking.booking_id || booking.id;
    if (!bookingId) return;
    router.push(`/stay-details?bookingId=${bookingId}&viewOnly=1&from=cart`);
  };

  return (
    <div className="cart-page">
      <Navbar />
      <main style={{ maxWidth: 1100, margin: "0 auto", padding: "24px 16px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
          <h1 style={{ fontSize: 24, fontWeight: 700, margin: 0 }}>Giỏ đặt phòng</h1>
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

        {error && (
          <p style={{ color: "red" }}>
            {error.message || error.detail || String(error)}
          </p>
        )}

        {loading && <p>Đang tải giỏ...</p>}

        {!loading && visibleBookings.length === 0 && (
          <p style={{ marginTop: 16 }}>
            Chưa có đơn đặt phòng chưa check-in trong tương lai.
            {" "}
            <Link href="/home" style={{ color: "#2563eb" }}>Về trang chủ</Link>
          </p>
        )}

        {!loading && visibleBookings.length > 0 && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 12 }}>
            {visibleBookings.map((item) => {
              const bookingDisplayId = item.booking_id || item.id;
              const amenities = parseAmenities(item.special_request);
              const amenitySurchargeVnd = getAmenitySurchargeVnd(item.special_request);
              const roomTypeName =
                item.room_type?.name ||
                "Loại phòng —";
              const roomTypeId =
                item.room_type?.room_type_id ?? item.room_type_id ?? null;
              const canCancel = !["checked_in", "completed", "cancelled"].includes(String(item.status || "").toLowerCase());
              return (
              <div
                key={bookingDisplayId}
                role="button"
                tabIndex={0}
                onClick={() => openBookingDetail(item)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    openBookingDetail(item);
                  }
                }}
                style={{
                  border: "1px solid #e5e7eb",
                  borderRadius: 10,
                  padding: 12,
                  display: "grid",
                  gridTemplateColumns: "1fr auto",
                  gap: 8,
                  cursor: "pointer",
                }}
              >
                <div>
                  <div style={{ color: "#2563eb", fontWeight: 700, marginBottom: 2 }}>
                    ID đặt phòng: #{bookingDisplayId}
                  </div>
                  <div style={{ fontWeight: 700 }}>
                    Loại phòng: {roomTypeName ||
                      (roomTypeId ? `Loại phòng ${roomTypeId}` : "Loại phòng —")}{" "}
                    {item.room?.room_number
                      ? `(Phòng #${item.room.room_number})`
                      : item.room_id
                      ? `(Phòng #${item.room_id})`
                      : ""}
                  </div>
                  <div style={{ color: "#4b5563", fontSize: 13 }}>
                    {item.check_in_date} → {item.check_out_date} · {item.num_adults} khách
                  </div>
                  <div style={{ color: "#4b5563", fontSize: 13 }}>
                    Tên khách: {item.guest_full_name || "—"}
                  </div>
                  <div style={{ color: "#4b5563", fontSize: 13 }}>
                    Số điện thoại: {item.guest_phone || "—"}
                  </div>
                  <div style={{ color: "#4b5563", fontSize: 13 }}>
                    Email: {item.guest_email || "—"}
                  </div>
                  {(item.total_price || amenitySurchargeVnd > 0) && (
                    <div style={{ color: "#111827", fontSize: 13, fontWeight: 600 }}>
                      Tổng tiền: {formatRoomPrice(item.total_price || 0, item.currency || "USD")}
                    </div>
                  )}
                  {amenitySurchargeVnd > 0 && (
                    <div style={{ color: "#111827", fontSize: 13 }}>
                      Phụ phí tiện ích: +{formatVnd(amenitySurchargeVnd)}
                    </div>
                  )}
                  {amenities.length > 0 && (
                    <div style={{ color: "#111827", fontSize: 13 }}>
                      Tiện ích: {amenities.join(", ")}
                    </div>
                  )}
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCancelBooking(item);
                    }}
                    disabled={loadingId === bookingDisplayId || !canCancel}
                    style={{
                      padding: "8px 12px",
                      borderRadius: 8,
                      border: "1px solid #ef4444",
                      background: canCancel ? "#fff1f2" : "#f3f4f6",
                      color: canCancel ? "#b91c1c" : "#9ca3af",
                      cursor: loadingId === bookingDisplayId || !canCancel ? "not-allowed" : "pointer",
                      fontWeight: 600,
                    }}
                  >
                    {loadingId === bookingDisplayId ? "Đang hủy..." : "Hủy đặt phòng"}
                  </button>
                </div>
              </div>
              );
            })}
          </div>
        )}
        {/* end items */}
      </main>
      <Footer />
    </div>
  );
};

export default CartPage;

