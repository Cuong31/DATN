"use client";
import React, { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "../../../lib/hooks/useAuth";
import { createBooking } from "../../../lib/api/bookings";
import { convertToVnd, formatRoomPrice, formatVnd } from "../../../lib/utils/pricing";
import AmenitiesSelector from "./AmenitiesSelector";
import { addCartItem } from "../../../lib/api/cart";
import { translateAmenityLabel } from "../../../lib/utils/amenityI18n";

const BookingForm = ({
  roomId,
  room,
  amenityOptions = [],
  amenityPriceMap = {},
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
  recommendationPreview = null,
  onRequestServiceSuggestions,
}) => {
  const router = useRouter();
  const { user, authenticated } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [suggestionNotice, setSuggestionNotice] = useState("");
  const [suggestionLoading, setSuggestionLoading] = useState(false);
  const searchParams = useSearchParams();
  const roomInstanceId = searchParams.get("room"); // optional selected room
  const checkInParam = searchParams.get("checkIn") || "";
  const checkOutParam = searchParams.get("checkOut") || "";
  const guestsParam = searchParams.get("guests") || "";
  const [formData, setFormData] = useState({
    full_name: user?.full_name || "",
    email: user?.email || "",
    phone: user?.phone || "",
    check_in: "",
    check_out: "",
    guests: 1,
    amenities: [],
  });

  useEffect(() => {
    if (!user) return;
    setFormData((prev) => ({
      ...prev,
      full_name: prev.full_name || user.full_name || "",
      email: prev.email || user.email || "",
      phone: prev.phone || user.phone || "",
    }));
  }, [user]);

  useEffect(() => {
    const nextGuests = Number(guestsParam || 1);
    const hasUrlPrefill = Boolean(checkInParam || checkOutParam || guestsParam);
    if (!hasUrlPrefill) return;

    setFormData((prev) => {
      const next = {
        ...prev,
        check_in: prev.check_in || checkInParam || "",
        check_out: prev.check_out || checkOutParam || "",
        guests: prev.guests && Number(prev.guests) !== 1 ? prev.guests : nextGuests,
      };

      if (onStayDatesChange) {
        onStayDatesChange({
          check_in: next.check_in,
          check_out: next.check_out,
          num_adults: Number(next.guests || 1),
        });
      }

      return next;
    });
  }, [checkInParam, checkOutParam, guestsParam, onStayDatesChange]);

  const rawPrice = room?.price_with_delta ?? room?.base_price ?? room?.price;
  const priceValue = Number(rawPrice);
  const baseRoomPriceVnd = convertToVnd(priceValue, room?.currency) || 0;

  const resolvedAmenityPriceMap = React.useMemo(() => {
    const map = {};
    (amenityOptions || []).forEach((name) => {
      map[name] = Number(amenityPriceMap?.[name] || 0);
    });
    return map;
  }, [amenityOptions, amenityPriceMap]);

  const normalizeText = (value) =>
    String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
  const selectedAddonReference = React.useMemo(() => {
    const recommendationItems = Array.isArray(recommendationPreview?.recommendations)
      ? recommendationPreview.recommendations
      : [];
    return (Array.isArray(selectedAddons) ? selectedAddons : [])
      .map((selectedItem) => {
        const addonId = Number(selectedItem?.addon_id || 0);
        if (!addonId) return null;
        const detail = recommendationItems.find(
          (item) => Number(item?.addon_id || 0) === addonId
        );
        return {
          addonId,
          name: detail?.name || "",
          qty: Number(selectedItem?.qty || 1),
          priceVnd: Number(convertToVnd(detail?.price || 0, detail?.currency || "VND") || 0),
        };
      })
      .filter(Boolean);
  }, [selectedAddons, recommendationPreview]);
  const selectedAddonNameSet = React.useMemo(() => {
    const set = new Set();
    selectedAddonReference.forEach((item) => {
      const raw = normalizeText(item.name);
      const translated = normalizeText(translateAmenityLabel(item.name));
      if (raw) set.add(raw);
      if (translated) set.add(translated);
    });
    return set;
  }, [selectedAddonReference]);
  const isAddonBackedAmenity = (name) => {
    const raw = normalizeText(name);
    const translated = normalizeText(translateAmenityLabel(name));
    return selectedAddonNameSet.has(raw) || selectedAddonNameSet.has(translated);
  };
  const selectedAmenityTotalVnd = (formData.amenities || []).reduce((sum, item) => {
    if (isAddonBackedAmenity(item)) return sum;
    return sum + Number(resolvedAmenityPriceMap[item] || 0);
  }, 0);
  const selectedAddonTotalVnd = selectedAddonReference.reduce(
    (sum, item) => sum + Number(item.priceVnd || 0) * Number(item.qty || 1),
    0
  );
  const totalWithAmenitiesVnd = baseRoomPriceVnd + selectedAmenityTotalVnd + selectedAddonTotalVnd;
  const mapRecommendationsToAmenities = (recommendationItems = []) => {
    const pool = Array.isArray(amenityOptions) ? amenityOptions : [];
    const used = new Set();
    const matched = [];
    (Array.isArray(recommendationItems) ? recommendationItems : []).forEach((item) => {
      const recName = typeof item === "string" ? item : item?.name;
      if (!recName) return;
      const recNorm = normalizeText(recName);
      const recViNorm = normalizeText(translateAmenityLabel(recName));
      const candidate = pool.find((am) => {
        const amNorm = normalizeText(am);
        const amViNorm = normalizeText(translateAmenityLabel(am));
        return (
          amNorm === recNorm ||
          amViNorm === recNorm ||
          amNorm === recViNorm ||
          amViNorm === recViNorm ||
          amNorm.includes(recNorm) ||
          recNorm.includes(amNorm) ||
          amViNorm.includes(recNorm) ||
          recNorm.includes(amViNorm) ||
          amNorm.includes(recViNorm) ||
          recViNorm.includes(amNorm) ||
          amViNorm.includes(recViNorm) ||
          recViNorm.includes(amViNorm)
        );
      });
      if (candidate && !used.has(candidate)) {
        used.add(candidate);
        matched.push(candidate);
      }
    });
    return matched.slice(0, 3);
  };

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
      special_request: (formData.amenities || []).filter((item) => !isAddonBackedAmenity(item)).length
        ? `Amenities requested: ${formData.amenities
            .filter((item) => !isAddonBackedAmenity(item))
            .map((a) => `${a} (${formatVnd(resolvedAmenityPriceMap[a] || 0)})`)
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
          booking_ref_id: bookingId,
          room_type_id: result.data?.room_type?.room_type_id || bookingData.room_type_id,
          room_id: result.data?.room?.room_id || bookingData.room_id || null,
          guest_full_name: result.data?.guest_full_name || bookingData.guest_full_name || formData.full_name || "",
          guest_email: result.data?.guest_email || bookingData.guest_email || formData.email || "",
          guest_phone: result.data?.guest_phone || bookingData.guest_phone || formData.phone || "",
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

  const handleApplySuggestions = async () => {
    if (!canOpenServiceSuggestions) return;
    setSuggestionNotice("");
    if (recommendationPreview?.recommendations?.length) {
      const cachedSuggestions = mapRecommendationsToAmenities(recommendationPreview.recommendations);
      if (cachedSuggestions.length > 0) {
        setFormData((prev) => ({
          ...prev,
          amenities: cachedSuggestions,
        }));
        setSuggestionNotice(`Đã áp dụng lại ${cachedSuggestions.length} tiện ích từ gợi ý hiện tại.`);
      } else {
        setSuggestionNotice("Gợi ý hiện tại không khớp danh sách tiện ích để tự động chọn.");
      }
      return;
    }
    if (typeof onRequestServiceSuggestions === "function") {
      try {
        setSuggestionLoading(true);
        const result = await onRequestServiceSuggestions({
          ...formData,
          guests: Number(formData.guests || 1),
        });
        const suggestedAmenities = Array.from(
          new Set(Array.isArray(result?.suggestions) ? result.suggestions.filter(Boolean) : [])
        )
          .slice(0, 3);

        if (suggestedAmenities.length > 0) {
          setFormData((prev) => ({
            ...prev,
            amenities: suggestedAmenities,
          }));
        }
        if (result?.message) {
          setSuggestionNotice(result.message);
          if (suggestedAmenities.length > 0) {
            setSuggestionNotice(`${result.message} Đã tự động chọn ${suggestedAmenities.length} tiện ích.`);
          }
        }
      } catch (err) {
        setSuggestionNotice("Không thể tải gợi ý dịch vụ lúc này. Vui lòng thử lại.");
      } finally {
        setSuggestionLoading(false);
      }
    }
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
                  disabled={!canOpenServiceSuggestions || suggestionLoading}
                  style={{
                    padding: "6px 10px",
                    borderRadius: 8,
                    border: "1px solid #2563eb",
                    background: canOpenServiceSuggestions && !suggestionLoading ? "#eff6ff" : "#f3f4f6",
                    color: canOpenServiceSuggestions && !suggestionLoading ? "#1d4ed8" : "#9ca3af",
                    cursor: canOpenServiceSuggestions && !suggestionLoading ? "pointer" : "not-allowed",
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                >
                  {suggestionLoading ? "Đang gợi ý..." : "Gợi ý dịch vụ"}
                </button>
              </div>
            </div>
            <AmenitiesSelector
              amenities={amenityOptions}
              selected={formData.amenities}
              amenityPriceMap={resolvedAmenityPriceMap}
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
            {recommendationPreview?.recommendations?.length ? (
              <div
                style={{
                  marginTop: 12,
                  border: "1px solid #dbeafe",
                  background: "#f8fbff",
                  borderRadius: 12,
                  padding: 12,
                  display: "grid",
                  gap: 10,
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
                    Gợi ý cho bạn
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
                    Phổ biến với khách tương tự
                  </span>
                </div>

                <div>
                  <div style={{ fontWeight: 700, color: "#111827" }}>
                    Nhóm khách phù hợp: {recommendationPreview.cluster_name || "Khách có nhu cầu tương tự"}
                  </div>
                  <div style={{ fontSize: 13, color: "#4b5563", marginTop: 4 }}>
                    {recommendationPreview.cluster_description || "Các gợi ý này được chọn lọc từ những booking tương tự."}
                  </div>
                </div>

                <div style={{ display: "grid", gap: 8 }}>
                  {recommendationPreview.recommendations.map((item) => (
                    <div
                      key={item.addon_id || item.name}
                      style={{
                        border: "1px solid #e5e7eb",
                        borderRadius: 10,
                        background: "#fff",
                        padding: 10,
                        display: "grid",
                        gap: 4,
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                        <strong style={{ color: "#111827" }}>{item.name}</strong>
                        <span style={{ fontSize: 13, color: "#374151" }}>
                          {item.price ? formatRoomPrice(item.price, item.currency || "VND") : ""}
                        </span>
                      </div>
                      <div style={{ fontSize: 13, color: "#4b5563" }}>{item.reason}</div>
                    </div>
                  ))}
                </div>

                {recommendationPreview.insights?.length ? (
                  <div style={{ display: "grid", gap: 4 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: "#111827" }}>Insight hành vi</div>
                    {recommendationPreview.insights.slice(0, 3).map((insight) => (
                      <div key={insight} style={{ fontSize: 13, color: "#4b5563" }}>
                        • {insight}
                      </div>
                    ))}
                  </div>
                ) : null}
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
