/* eslint-disable react/no-unescaped-entities */
"use client";
import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Navbar from "../../../shared/components/layout/Navbar";
import Footer from "../../../shared/components/layout/Footer";
import { getBookingById, cancelBooking } from "../../../lib/api/bookings";
import { computeDisplayPrice, computeTotal, formatRoomPrice } from "../../../lib/utils/pricing";

const ReviewPage = () => {
  const searchParams = useSearchParams();
  const router = useRouter();
  const bookingId = searchParams.get("bookingId");

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!bookingId) {
      setLoading(false);
      return;
    }
    (async () => {
      setLoading(true);
      const res = await getBookingById(bookingId);
      if (res.success) {
        setBooking(res.data);
        setError(null);
      } else {
        setError(res.error);
      }
      setLoading(false);
    })();
  }, [bookingId]);

  const room = booking?.room_type;
  const pricePerNight = useMemo(() => computeDisplayPrice(room), [room]);
  const currency = booking?.currency || room?.currency || "USD";
  const total = useMemo(
    () =>
      computeTotal({
        pricePerNight,
        nights: booking?.night_count || 1,
        fees: 0,
      }),
    [pricePerNight, booking]
  );

  const handlePay = (method) => {
    if (!bookingId) return;
    alert(`Đã xử lý thanh toán cho đặt phòng ${bookingId} qua ${method} (demo)`);
  };

  const handleCancel = async () => {
    if (!bookingId) return;
    const res = await cancelBooking(bookingId);
    if (res.success) {
      alert("Đặt phòng đã được hủy. Phòng đã được trả lại.");
      router.push("/booking");
    } else {
      alert(res.error?.message || res.error?.detail || "Hủy đặt phòng thất bại");
    }
  };

  const guard = !bookingId && !loading;
  if (guard) {
    return (
      <div className="review-page">
        <Navbar />
        <main className="review-main" style={{ textAlign: "center", padding: 32 }}>
          <p>Thiếu thông tin đặt phòng. Vui lòng tạo đặt phòng trước.</p>
          <button
            style={{ marginTop: 12, padding: "10px 14px", borderRadius: 8, border: "1px solid #e5e7eb" }}
            onClick={() => router.push("/booking")}
          >
            Đi tới đặt phòng
          </button>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="review-page">
      <Navbar />

      <main className="review-main">
        <div className="review-card">
          <h2 className="review-title">Xem lại &amp; xác nhận</h2>

          <div className="review-layout">
            {/* LEFT: total */}
            <div className="review-left">
              <section className="review-section review-total-section">
                <div className="review-total-row">
                  <span>Tổng tiền</span>
                  <span className="review-total-amount">
                    {formatRoomPrice(total, currency)}
                  </span>
                </div>

                <div style={{ display: "grid", gap: 8, marginTop: 8 }}>
                  <button
                    className="review-pay-btn"
                    onClick={() => handlePay("thanh toán tại khách sạn")}
                    style={{ background: "#10b981" }}
                  >
                    Thanh toán tại khách sạn
                  </button>
                  <button
                    className="review-pay-btn"
                    onClick={() => handlePay("chuyển khoản")}
                    style={{ background: "#2563eb" }}
                  >
                    Thanh toán chuyển khoản
                  </button>
                </div>
                {booking?.status !== "cancelled" && (
                  <button
                    type="button"
                    onClick={handleCancel}
                    style={{
                      marginTop: 8,
                      width: "100%",
                      padding: "10px 14px",
                      borderRadius: 8,
                      border: "1px solid #ef4444",
                      background: "#fff1f2",
                      color: "#b91c1c",
                      cursor: "pointer",
                      fontWeight: 600,
                    }}
                  >
                    Hủy đặt phòng
                </button>
                )}
              </section>
            </div>

            {/* RIGHT: hotel summary */}
            <aside className="review-right">
              <h3 className="review-summary-title">Tóm tắt đặt phòng</h3>
              <div className="review-summary-subtitle">
                Mã đặt phòng: <span>{bookingId || "--"}</span>
              </div>

              <div className="review-summary-hotel">{room?.name || "Phòng"}</div>
              <div className="review-summary-hotel-sub">
                {room?.area || ""}
              </div>

              <div className="review-summary-dates">
                <div className="review-date-card">
                  <div className="review-date-label">Nhận phòng</div>
                  <div className="review-date-value">
                    {booking?.check_in_date || "--"}
                  </div>
                  <div className="review-date-time">Từ 14:00</div>
                </div>
                <div className="review-date-card">
                  <div className="review-date-label">Trả phòng</div>
                  <div className="review-date-value">
                    {booking?.check_out_date || "--"}
                  </div>
                  <div className="review-date-time">Trước 12:00</div>
                </div>
              </div>

              <div className="review-summary-block">
                <div className="review-summary-block-title">
                  (1x) {room?.name || "Phòng"}
                </div>
                <ul className="review-summary-list">
                  <li>
                    👤 {booking?.num_adults || room?.max_adults || 2} người lớn
                    {booking?.num_children ? `, ${booking.num_children} trẻ em` : ""}
                  </li>
                  {room?.breakfast_included && <li>Có bữa sáng</li>}
                  {room?.amenitiesLeft?.slice(0, 3).map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              </div>

              <div className="review-summary-block">
                <div className="review-summary-block-title">
                  Khách &amp; liên hệ
                </div>
                <div className="review-summary-text">
                  {booking?.guest_full_name || "--"}
                </div>
                <div className="review-summary-text">
                  {booking?.guest_phone || "--"}
                </div>
                <div className="review-summary-text">
                  {booking?.guest_email || "--"}
                </div>
                <div className="review-summary-text small">
                  Trạng thái: {booking?.status || "--"}
                </div>
              </div>
            </aside>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default ReviewPage;
