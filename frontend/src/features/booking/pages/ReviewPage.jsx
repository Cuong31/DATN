/* eslint-disable react/no-unescaped-entities */
"use client";
import React, { useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Navbar from "../../../shared/components/layout/Navbar";
import Footer from "../../../shared/components/layout/Footer";
import { cancelBooking } from "../../../lib/api/bookings";
import { formatRoomPrice } from "../../../lib/utils/pricing";
import { useStayReview } from "../../../lib/hooks/useStayReview";
import { useBooking } from "../../../lib/hooks/useBooking";

const ReviewPage = () => {
  const searchParams = useSearchParams();
  const router = useRouter();
  const bookingId = searchParams.get("bookingId");
  const { stayReview, loading, error } = useStayReview(bookingId);
  const { booking, loading: bookingLoading, error: bookingError } = useBooking(bookingId);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState("hotel");

  const stay = {
    booking_id: stayReview?.stay?.booking_id ?? booking?.booking_id,
    status: stayReview?.stay?.status ?? booking?.status ?? "",
    check_in_date: stayReview?.stay?.check_in_date ?? booking?.check_in_date ?? "",
    check_out_date: stayReview?.stay?.check_out_date ?? booking?.check_out_date ?? "",
    night_count: stayReview?.stay?.night_count ?? booking?.night_count ?? 1,
    num_adults: stayReview?.stay?.num_adults ?? booking?.num_adults ?? 0,
    num_children: stayReview?.stay?.num_children ?? booking?.num_children ?? 0,
  };
  const room = {
    name: stayReview?.room?.name ?? booking?.room_type?.name ?? "Phòng",
    type: stayReview?.room?.type ?? booking?.room_type?.type ?? null,
    hotel_name: stayReview?.room?.hotel_name ?? booking?.room_type?.area ?? null,
    room_number: stayReview?.room?.room_number ?? booking?.room?.room_number ?? null,
    breakfast_included: stayReview?.room?.breakfast_included ?? booking?.room_type?.breakfast_included ?? false,
    max_adults: stayReview?.room?.max_adults ?? booking?.room_type?.max_adults ?? 0,
  };
  const guest = {
    full_name: stayReview?.guest?.full_name ?? booking?.guest_full_name ?? "",
    email: stayReview?.guest?.email ?? booking?.guest_email ?? "",
    phone: stayReview?.guest?.phone ?? booking?.guest_phone ?? "",
  };
  const pricing = {
    room_subtotal: stayReview?.pricing?.room_subtotal ?? booking?.total_price ?? 0,
    addon_subtotal: stayReview?.pricing?.addon_subtotal ?? 0,
    tax_fee: stayReview?.pricing?.tax_fee ?? 0,
    currency: stayReview?.pricing?.currency ?? booking?.currency ?? "USD",
    grand_total: stayReview?.pricing?.grand_total ?? booking?.total_price ?? 0,
  };
  const policies = Array.isArray(stayReview?.policies) ? stayReview.policies : [];
  const addons = Array.isArray(stayReview?.addons) ? stayReview.addons : [];
  const isLoading = loading || bookingLoading;
  const displayError = error || bookingError;

  const handlePay = (method) => {
    if (!bookingId) return;
    setSelectedPaymentMethod(method);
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

  const guard = !bookingId && !isLoading;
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

          {isLoading ? <p>Đang tải thông tin thanh toán...</p> : null}
          {displayError && !stay.booking_id ? (
            <div style={{ color: "red", marginBottom: 12 }}>
              {displayError.message || displayError.detail || "Không thể tải thông tin đặt phòng"}
            </div>
          ) : null}

          <div className="review-layout">
            <section className="review-unified-section review-left">
              <h3 className="review-summary-title">Tóm tắt đặt phòng</h3>
              <div className="review-summary-subtitle">
                Mã đặt phòng: <span>{bookingId || "--"}</span>
              </div>

              <div className="review-summary-hotel">{room?.name || "Phòng"}</div>
              <div className="review-summary-hotel-sub">
                {[room?.type, room?.hotel_name].filter(Boolean).join(" · ")}
              </div>

              <div className="review-summary-dates">
                <div className="review-date-card">
                  <div className="review-date-label">Nhận phòng</div>
                  <div className="review-date-value">
                    {stay?.check_in_date || "--"}
                  </div>
                  <div className="review-date-time">Từ 14:00</div>
                </div>
                <div className="review-date-card">
                  <div className="review-date-label">Trả phòng</div>
                  <div className="review-date-value">
                    {stay?.check_out_date || "--"}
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
                    👤 {stay?.num_adults || room?.max_adults || 2} người lớn
                    {stay?.num_children ? `, ${stay.num_children} trẻ em` : ""}
                  </li>
                  {room?.breakfast_included && <li>Có bữa sáng</li>}
                  <li>{stay?.night_count || 1} đêm</li>
                  {room?.room_number ? <li>Phòng #{room.room_number}</li> : null}
                </ul>
              </div>

              <div className="review-summary-block">
                <div className="review-summary-block-title">
                  Khách &amp; liên hệ
                </div>
                <div className="review-summary-text">
                  {guest?.full_name || "--"}
                </div>
                <div className="review-summary-text">
                  {guest?.phone || "--"}
                </div>
                <div className="review-summary-text">
                  {guest?.email || "--"}
                </div>
                <div className="review-summary-text small">
                  Trạng thái: {stay?.status || "--"}
                </div>
              </div>

              {addons.length ? (
                <div className="review-summary-block">
                  <div className="review-summary-block-title">Dịch vụ bổ sung</div>
                  {addons.map((item, index) => (
                    <div key={`${item.addon_id || item.name}-${index}`} className="review-summary-text">
                      {item.name} · SL {item.qty || 1}
                    </div>
                  ))}
                </div>
              ) : null}

              {policies.length ? (
                <div className="review-summary-block">
                  <div className="review-summary-block-title">Chính sách lưu trú</div>
                  {policies.slice(0, 2).map((policy) => (
                    <div
                      key={policy.code || policy.title}
                      className="review-summary-text"
                      style={{ marginTop: 8, overflowWrap: "anywhere" }}
                    >
                      {policy.title}: {policy.description}
                    </div>
                  ))}
                </div>
              ) : null}
            </section>

            <aside className="review-right">
              <section className="review-section review-total-section">
              <div className="review-total-row" style={{ fontSize: 14, fontWeight: 500 }}>
                <span>Tiền phòng</span>
                <span>{formatRoomPrice(pricing.room_subtotal || 0, pricing.currency || "USD")}</span>
              </div>
              <div className="review-total-row" style={{ fontSize: 14, fontWeight: 500 }}>
                <span>Dịch vụ bổ sung</span>
                <span>{formatRoomPrice(pricing.addon_subtotal || 0, pricing.currency || "USD")}</span>
              </div>
              <div className="review-total-row" style={{ fontSize: 14, fontWeight: 500 }}>
                <span>Thuế / phí</span>
                <span>{formatRoomPrice(pricing.tax_fee || 0, pricing.currency || "USD")}</span>
              </div>
              <div className="review-total-row">
                <span>Tổng tiền</span>
                <span className="review-total-amount">
                  {formatRoomPrice(pricing.grand_total || 0, pricing.currency || "USD")}
                </span>
              </div>

              <div style={{ fontSize: 13, color: "#6b7280", marginTop: 8 }}>
                Phương thức đang chọn:{" "}
                <strong>
                  {selectedPaymentMethod === "hotel" ? "Thanh toán tại khách sạn" : "Chuyển khoản"}
                </strong>
              </div>

              <div style={{ display: "grid", gap: 8, marginTop: 8 }}>
                <button
                  className="review-pay-btn"
                  onClick={() => handlePay("hotel")}
                  style={{ background: "#10b981" }}
                >
                  Thanh toán tại khách sạn
                </button>
                <button
                  className="review-pay-btn"
                  onClick={() => handlePay("bank_transfer")}
                  style={{ background: "#2563eb" }}
                >
                  Thanh toán chuyển khoản
                </button>
              </div>
              {stay?.status !== "cancelled" && (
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
            </aside>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default ReviewPage;
