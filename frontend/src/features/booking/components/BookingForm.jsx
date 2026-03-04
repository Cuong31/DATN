"use client";
import React, { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "../../../lib/hooks/useAuth";
import { createBooking } from "../../../lib/api/bookings";
import { convertToVnd, formatRoomPrice, formatVnd } from "../../../lib/utils/pricing";
import AmenitiesSelector from "./AmenitiesSelector";
import { addCartItem } from "../../../lib/api/cart";

const BookingForm = ({
  roomId,
  room,
  amenityOptions = [],
  amenityLoading = false,
  amenityError,
  onReloadAmenities,
  bookingSessionId,
  selectedAddons = [],
  onStayDatesChange,
  onFormStateChange,
  onBeforeSubmit,
  submitSignal,
  canOpenServiceSuggestions = false,
  personalizedAmenitySuggestions = [],
}) => {
  const router = useRouter();
  const { user, authenticated } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [suggestionNotice, setSuggestionNotice] = useState("");
  const searchParams = useSearchParams();
  const roomInstanceId = searchParams.get("room"); // optional selected room
  const [formData, setFormData] = useState({
    full_name: user?.full_name || "",
    email: user?.email || "",
    phone: user?.phone || "",
    check_in: "",
    check_out: "",
    guests: 1,
    amenities: [],
  });

  const rawPrice = room?.price_with_delta ?? room?.base_price ?? room?.price;
  const priceValue = Number(rawPrice);
  const baseRoomPriceVnd = convertToVnd(priceValue, room?.currency) || 0;

  const amenityPriceMap = React.useMemo(() => {
    // Randomize once per page render and keep stable while user is booking.
    const presetPrices = [30000, 40000, 50000];
    const map = {};
    (amenityOptions || []).forEach((name) => {
      const amount = presetPrices[Math.floor(Math.random() * presetPrices.length)];
      map[name] = amount;
    });
    return map;
  }, [amenityOptions]);

  const selectedAmenityTotalVnd = (formData.amenities || []).reduce(
    (sum, item) => sum + Number(amenityPriceMap[item] || 0),
    0
  );
  const totalWithAmenitiesVnd = baseRoomPriceVnd + selectedAmenityTotalVnd;

  const handleChange = (e) => {
    const next = {
      ...formData,
      [e.target.name]: e.target.value,
    };
    setFormData(next);
    if (onStayDatesChange && (e.target.name === "check_in" || e.target.name === "check_out" || e.target.name === "guests")) {
      onStayDatesChange({
        check_in: next.check_in,
        check_out: next.check_out,
        num_adults: Number(next.guests || 1),
    });
    }
  };

  useEffect(() => {
    if (!onFormStateChange) return;
    const isComplete =
      formData.full_name &&
      formData.email &&
      formData.phone &&
      formData.check_in &&
      formData.check_out &&
      formData.guests;
    onFormStateChange({
      isComplete: Boolean(isComplete),
      hasAmenitySelection: (formData.amenities || []).length > 0,
      amenityTotalVnd: selectedAmenityTotalVnd,
      data: formData,
    });
  }, [formData, onFormStateChange, selectedAmenityTotalVnd]);

  const submitBooking = async () => {
    setError(null);
    setLoading(true);

    if (!authenticated) {
      setError("Vui lòng đăng nhập để đặt phòng");
      setLoading(false);
      const currentBookingPath = `/booking${
        searchParams.toString() ? `?${searchParams.toString()}` : ""
      }`;
      router.push(`/login?redirect=${encodeURIComponent(currentBookingPath)}`);
      return;
    }

    if (!roomId) {
      setError("Cần có mã phòng");
      setLoading(false);
      return;
    }

    const bookingData = {
      room_type_id: parseInt(roomId, 10),
      room_id: roomInstanceId ? parseInt(roomInstanceId, 10) : null,
      guest_full_name: formData.full_name,
      guest_email: formData.email,
      guest_phone: formData.phone,
      check_in_date: formData.check_in,
      check_out_date: formData.check_out,
      num_adults: parseInt(formData.guests, 10),
      num_children: 0,
      special_request: formData.amenities.length
        ? `Amenities requested: ${formData.amenities
            .map((a) => `${a} (${formatVnd(amenityPriceMap[a] || 0)})`)
            .join(", ")}`
        : "",
      currency: 'USD',
      booking_session_id: bookingSessionId || undefined,
      selected_addons: selectedAddons?.length ? selectedAddons : undefined,
    };

    const result = await createBooking(bookingData);

    if (result.success) {
      const bookingId = result.data?.booking_id || result.data?.id;
      if (!bookingId) {
        setError("Không nhận được mã đặt phòng, vui lòng thử lại.");
      } else {
        // Tự động lưu vào giỏ sau khi đặt thành công
        const cartPayload = {
          room_type_id: result.data?.room_type?.room_type_id || bookingData.room_type_id,
          room_id: result.data?.room?.room_id || bookingData.room_id || null,
          check_in_date: result.data?.check_in_date || bookingData.check_in_date,
          check_out_date: result.data?.check_out_date || bookingData.check_out_date,
          num_adults: result.data?.num_adults ?? bookingData.num_adults,
          num_children: result.data?.num_children ?? bookingData.num_children,
          special_request: result.data?.special_request || bookingData.special_request || "",
          price_snapshot: result.data?.total_price || null,
          currency: result.data?.currency || bookingData.currency || "USD",
        };
        try {
          await addCartItem(cartPayload);
        } catch (err) {
          console.error("Add to cart failed", err);
        }
        router.push(`/stay-details?bookingId=${bookingId}`);
      }
    } else {
      setError(result.error?.message || result.error?.detail || "Không thể tạo đặt phòng");
    }
    setLoading(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (onBeforeSubmit && !onBeforeSubmit()) {
      return;
    }
    await submitBooking();
  };

  const handleApplySuggestions = () => {
    if (!canOpenServiceSuggestions) return;
    if (!Array.isArray(personalizedAmenitySuggestions) || personalizedAmenitySuggestions.length === 0) {
      setSuggestionNotice("Chưa có dữ liệu gợi ý hoặc hệ thống đang tải gợi ý dịch vụ.");
      return;
    }
    setFormData((prev) => {
      const merged = Array.from(new Set([...(prev.amenities || []), ...personalizedAmenitySuggestions]));
      return { ...prev, amenities: merged };
    });
    setSuggestionNotice(`Đã tự chọn: ${personalizedAmenitySuggestions.join(", ")}`);
  };

  const lastSignalRef = useRef(null);
  useEffect(() => {
    if (!submitSignal) return;
    if (lastSignalRef.current === submitSignal) return;
    lastSignalRef.current = submitSignal;
    submitBooking();
  }, [submitSignal]);

  return (
    <div className="booking-form-panel">
      {/* Stepper */}
      <div className="booking-steps">
        <div className="booking-step booking-step-active">1. Thông tin khách</div>
        <div className="booking-step">2. Chi tiết lưu trú</div>
        <div className="booking-step">3. Xác nhận</div>
      </div>

      {/* Form content */}
      <div className="booking-form-inner">
        <h3 className="booking-section-title">Thông tin khách</h3>
        <p className="booking-section-subtitle">
          Vui lòng điền đầy đủ thông tin để hệ thống giữ phòng chính xác cho bạn.
        </p>

        {error && (
          <div className="booking-error-alert">
            {error}
          </div>
        )}

        <form className="booking-form" onSubmit={handleSubmit}>
          <div className="booking-field">
            <label className="booking-label">
              Họ và tên<span className="booking-label-required">*</span>
            </label>
            <input
              type="text"
              name="full_name"
              className="booking-input booking-input-full"
              value={formData.full_name}
              onChange={handleChange}
              placeholder="Nguyễn Văn A"
              autoComplete="name"
              required
            />
          </div>

          <div className="booking-grid-2">
            <div className="booking-field">
              <label className="booking-label">
                Email<span className="booking-label-required">*</span>
              </label>
              <input
                type="email"
                name="email"
                className="booking-input booking-input-full"
                value={formData.email}
                onChange={handleChange}
                placeholder="email@example.com"
                autoComplete="email"
                required
              />
            </div>

            <div className="booking-field">
              <label className="booking-label">
                Số điện thoại<span className="booking-label-required">*</span>
              </label>
              <input
                type="tel"
                name="phone"
                className="booking-input booking-input-full"
                value={formData.phone}
                onChange={handleChange}
                placeholder="09xxxxxxxx"
                autoComplete="tel"
                required
              />
            </div>
          </div>

          <div className="booking-grid-2">
            <div className="booking-field">
              <label className="booking-label">
                Ngày nhận phòng<span className="booking-label-required">*</span>
              </label>
              <input
                type="date"
                name="check_in"
                className="booking-input booking-input-full"
                value={formData.check_in}
                onChange={handleChange}
                required
              />
            </div>

            <div className="booking-field">
              <label className="booking-label">
                Ngày trả phòng<span className="booking-label-required">*</span>
              </label>
              <input
                type="date"
                name="check_out"
                className="booking-input booking-input-full"
                value={formData.check_out}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="booking-field">
            <label className="booking-label">
              Số khách<span className="booking-label-required">*</span>
            </label>
            <input
              type="number"
              name="guests"
              className="booking-input booking-input-full"
              value={formData.guests}
              onChange={handleChange}
              min="1"
              max={room?.max_adults || 10}
              required
            />
            {room?.max_adults && (
              <div className="booking-helper-text">
                Tối đa {room.max_adults} khách/phòng
              </div>
            )}
          </div>

          <div className="booking-field">
            <div className="booking-field-header">
              <label className="booking-label booking-label-inline">
                Chọn tiện ích thêm
              </label>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", justifyContent: "flex-end" }}>
                <span className="booking-helper-text">
                  Không trùng tiện ích phòng
                </span>
                <button
                  type="button"
                  onClick={handleApplySuggestions}
                  disabled={!canOpenServiceSuggestions}
                  style={{
                    padding: "6px 10px",
                    borderRadius: 8,
                    border: "1px solid #2563eb",
                    background: canOpenServiceSuggestions ? "#eff6ff" : "#f3f4f6",
                    color: canOpenServiceSuggestions ? "#1d4ed8" : "#9ca3af",
                    cursor: canOpenServiceSuggestions ? "pointer" : "not-allowed",
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                >
                  Gợi ý dịch vụ
                </button>
              </div>
            </div>
            <AmenitiesSelector
              amenities={amenityOptions}
              selected={formData.amenities}
              amenityPriceMap={amenityPriceMap}
              loading={amenityLoading}
              onChange={(next) =>
                setFormData((f) => ({
                  ...f,
                  amenities: next,
                }))
              }
              />
            <div className="booking-helper-text" style={{ marginTop: 4 }}>
              Phụ phí tiện ích đã chọn: <strong>{formatVnd(selectedAmenityTotalVnd)}</strong>
            </div>
            <div className="booking-helper-text">
              Tạm tính sau tiện ích: <strong>{formatVnd(totalWithAmenitiesVnd)}</strong>
            </div>
            {suggestionNotice ? (
              <div className="booking-helper-text" style={{ marginTop: 6 }}>
                {suggestionNotice}
              </div>
            ) : null}
          </div>

          <div className="booking-field booking-submit-wrap">
            <button
              type="submit"
              className="booking-submit-btn booking-input-full"
              disabled={loading}
            >
              {loading
                ? "Đang xử lý..."
                : `Tiếp tục đến chi tiết lưu trú · ${formatVnd(totalWithAmenitiesVnd)}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default BookingForm;
