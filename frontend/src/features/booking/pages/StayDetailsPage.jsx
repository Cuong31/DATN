"use client";
import React, { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useBooking } from "../../../lib/hooks/useBooking";
import { computeDisplayPrice, computeTotal, convertToVnd, formatRoomPrice, formatVnd } from "../../../lib/utils/pricing";
import BookingSummarySticky from "../components/BookingSummarySticky";
import { cancelBooking } from "../../../lib/api/bookings";
import { translateAmenityLabel } from "../../../lib/utils/amenityI18n";

const StayDetailsForm = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const bookingId = searchParams.get("bookingId");
  const viewOnly = searchParams.get("viewOnly") === "1";
  const from = searchParams.get("from");
  const { booking, loading, error } = useBooking(bookingId);
  const [agreeDeposit, setAgreeDeposit] = useState(false);

  const room = booking?.room || booking?.room_type;
  const pricePerNight = computeDisplayPrice(room);
  const computedRoomTotal = computeTotal({
    pricePerNight,
    nights: booking?.night_count || 1,
    fees: 0,
  });
  const currency = booking?.currency || room?.currency || "USD";

  const goToReview = () => {
    if (!bookingId) return;
    router.push(`/review?bookingId=${bookingId}`);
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

  const handleCloseView = () => {
    if (from === "cart") {
      router.push("/cart");
      return;
    }
    router.back();
  };

  const selectedAmenities = (booking?.special_request || "")
    .replace(/^Amenities requested:\s*/i, "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  const amenitySurchargeVnd = ((booking?.special_request || "").match(/\(([\d.,\s]+)\s*(?:đ|vnd)\)/gi) || [])
    .reduce((sum, token) => {
      const numeric = String(token).replace(/[^\d]/g, "");
      const value = Number(numeric || 0);
      return sum + (Number.isNaN(value) ? 0 : value);
    }, 0);
  const fallbackTotalVnd =
    (convertToVnd(computedRoomTotal || 0, currency) || 0) + Number(amenitySurchargeVnd || 0);
  const displayTotal = booking?.total_price ?? computedRoomTotal;

  if (!bookingId && !loading) {
    return (
      <div className="stay-form" style={{ padding: 24 }}>
        <p>Thiếu thông tin đặt phòng. Vui lòng tạo đặt phòng trước.</p>
        <button
          className="stay-continue-btn"
          onClick={() => router.push("/booking")}
          style={{ marginTop: 12 }}
        >
          Đi tới đặt phòng
        </button>
      </div>
    );
  }

  return (
    <div className="stay-details-layout">
    <div className="stay-form stay-form-main">
        {viewOnly && (
          <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 8 }}>
            <button
              type="button"
              onClick={handleCloseView}
              aria-label="Đóng chi tiết đặt phòng"
              style={{
                width: 32,
                height: 32,
                borderRadius: "9999px",
                border: "1px solid #ef4444",
                background: "#fff1f2",
                color: "#b91c1c",
                fontSize: 18,
                lineHeight: 1,
                cursor: "pointer",
                fontWeight: 700,
              }}
            >
              X
            </button>
          </div>
        )}
        {loading && <p>Đang tải đặt phòng...</p>}
        {error && (
          <div style={{ color: "red", marginBottom: 12 }}>
            {error.message || "Không thể tải đặt phòng"}
          </div>
        )}

      {/* Guest Info */}
      <section className="stay-block">
        <h3 className="stay-block-title">Thông tin khách</h3>

        <div className="stay-info-row">
          <span>Họ và tên:</span>
            <strong>{booking?.guest_full_name || "--"}</strong>
        </div>

        <div className="stay-info-row">
          <span>Email:</span>
            <strong>{booking?.guest_email || "--"}</strong>
        </div>

        <div className="stay-info-row">
          <span>Số điện thoại:</span>
            <strong>{booking?.guest_phone || "--"}</strong>
        </div>
      </section>

      {/* Room Info */}
      <section className="stay-block">
        <h3 className="stay-block-title">Thông tin phòng</h3>

        <div className="stay-info-row">
          <span>Phòng:</span>
            <strong>{room?.name || "Phòng"}</strong>
        </div>

        <div className="stay-info-row">
          <span>Số khách:</span>
            <strong>
              {booking?.num_adults || 0} người lớn
              {booking?.num_children ? `, ${booking.num_children} trẻ em` : ""}
            </strong>
        </div>

          {room?.breakfast_included && (
        <div className="stay-info-row">
          <span>Bữa sáng:</span>
          <strong>Bao gồm</strong>
        </div>
          )}

          {selectedAmenities.length > 0 && (
            <div className="stay-info-row">
              <span>Tiện ích thêm:</span>
              <strong>{selectedAmenities.map((item) => translateAmenityLabel(item)).join(", ")}</strong>
            </div>
          )}
      </section>

      {/* Check-in/out */}
      <section className="stay-block">
        <h3 className="stay-block-title">Thời gian lưu trú</h3>

        <div className="stay-info-row">
          <span>Nhận phòng:</span>
            <strong>{booking?.check_in_date || "--"}</strong>
        </div>

        <div className="stay-info-row">
          <span>Trả phòng:</span>
            <strong>{booking?.check_out_date || "--"}</strong>
        </div>
      </section>

      {/* Total */}
      <div className="stay-total">
        <span>Tổng cộng:</span>
          <strong>
            {booking?.total_price != null
              ? formatRoomPrice(displayTotal, currency)
              : formatVnd(fallbackTotalVnd)}
          </strong>
      </div>

      {!viewOnly && (
        <>
          {/* Continue button */}
          <button
            className="stay-continue-btn"
            onClick={goToReview}
            disabled={!bookingId || !agreeDeposit}
          >
            Tiếp tục thanh toán
          </button>
          <label className="stay-agree-label">
            <input
              type="checkbox"
              checked={agreeDeposit}
              onChange={(e) => setAgreeDeposit(e.target.checked)}
            />
            Tôi đồng ý đặt cọc/điều khoản đặt phòng trước khi tiếp tục
          </label>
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
        </>
      )}
      </div>

      <BookingSummarySticky
        room={room}
        checkIn={booking?.check_in_date}
        checkOut={booking?.check_out_date}
        guests={booking?.num_adults}
        totalPrice={booking?.total_price}
        currency={currency}
        amenitySurchargeVnd={amenitySurchargeVnd}
      />
    </div>
  );
};

export default StayDetailsForm;
