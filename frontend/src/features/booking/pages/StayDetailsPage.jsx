"use client";
import React, { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Navbar from "../../../shared/components/layout/Navbar";
import Footer from "../../../shared/components/layout/Footer";
import BookingSummarySticky from "../components/BookingSummarySticky";
import { cancelBooking, updateBooking } from "../../../lib/api/bookings";
import { useStayReview } from "../../../lib/hooks/useStayReview";
import { useBooking } from "../../../lib/hooks/useBooking";
import { formatRoomPrice } from "../../../lib/utils/pricing";
import { translateAmenityLabel } from "../../../lib/utils/amenityI18n";

const cardStyle = {
  border: "1px solid #e5e7eb",
  borderRadius: 16,
  background: "#fff",
  padding: 20,
  display: "grid",
  gap: 14,
};

const rowStyle = {
  display: "flex",
  justifyContent: "space-between",
  gap: 12,
  alignItems: "flex-start",
  fontSize: 14,
  color: "#374151",
};

const sectionHeaderButtonStyle = {
  border: "1px solid #d1d5db",
  background: "#fff",
  borderRadius: 999,
  padding: "8px 12px",
  fontSize: 13,
  fontWeight: 600,
  cursor: "pointer",
};

const StayDetailsPage = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const bookingId = searchParams.get("bookingId");
  const viewOnly = searchParams.get("viewOnly") === "1";
  const from = searchParams.get("from");
  const { stayReview, loading, error, reload } = useStayReview(bookingId);
  const { booking, loading: bookingLoading, error: bookingError } = useBooking(bookingId);
  const [agreeDeposit, setAgreeDeposit] = useState(false);
  const [guestDraft, setGuestDraft] = useState({
    full_name: "",
    email: "",
    phone: "",
  });
  const [editingGuest, setEditingGuest] = useState(false);
  const [savingGuest, setSavingGuest] = useState(false);
  const [actionError, setActionError] = useState("");

  const stay = useMemo(
    () => ({
      booking_id: stayReview?.stay?.booking_id ?? booking?.booking_id,
      status: stayReview?.stay?.status ?? booking?.status ?? "",
      check_in_date: stayReview?.stay?.check_in_date ?? booking?.check_in_date ?? "",
      check_out_date: stayReview?.stay?.check_out_date ?? booking?.check_out_date ?? "",
      night_count: stayReview?.stay?.night_count ?? booking?.night_count ?? 1,
      num_adults: stayReview?.stay?.num_adults ?? booking?.num_adults ?? 0,
      num_children: stayReview?.stay?.num_children ?? booking?.num_children ?? 0,
      special_request: stayReview?.stay?.special_request ?? booking?.special_request ?? "",
      can_cancel: stayReview?.stay?.can_cancel ?? booking?.can_cancel ?? true,
    }),
    [stayReview?.stay, booking]
  );
  const room = useMemo(
    () => ({
      room_type_id: stayReview?.room?.room_type_id ?? booking?.room_type?.room_type_id ?? booking?.room_type_id ?? null,
      room_id: stayReview?.room?.room_id ?? booking?.room_id ?? null,
      name: stayReview?.room?.name ?? booking?.room_type?.name ?? "Phòng",
      type: stayReview?.room?.type ?? booking?.room_type?.type ?? null,
      image:
        stayReview?.room?.image ??
        booking?.room?.image ??
        booking?.room_type?.image ??
        booking?.room_type?.main_image ??
        "/images/RoomsSection1.jpg",
      room_number: stayReview?.room?.room_number ?? booking?.room?.room_number ?? null,
      breakfast_included: stayReview?.room?.breakfast_included ?? booking?.room_type?.breakfast_included ?? false,
      max_adults: stayReview?.room?.max_adults ?? booking?.room_type?.max_adults ?? 0,
      max_children: stayReview?.room?.max_children ?? booking?.room_type?.max_children ?? 0,
      hotel_name: stayReview?.room?.hotel_name ?? booking?.room_type?.area ?? null,
      hotel_address: stayReview?.room?.hotel_address ?? null,
    }),
    [stayReview?.room, booking]
  );
  const guest = useMemo(
    () => ({
      full_name: stayReview?.guest?.full_name ?? booking?.guest_full_name ?? "",
      email: stayReview?.guest?.email ?? booking?.guest_email ?? "",
      phone: stayReview?.guest?.phone ?? booking?.guest_phone ?? "",
    }),
    [stayReview?.guest, booking]
  );
  const addons = Array.isArray(stayReview?.addons) ? stayReview.addons : [];
  const pricing = useMemo(
    () => ({
      room_price_per_night: stayReview?.pricing?.room_price_per_night ?? null,
      room_subtotal: stayReview?.pricing?.room_subtotal ?? booking?.total_price ?? 0,
      addon_subtotal: stayReview?.pricing?.addon_subtotal ?? 0,
      tax_fee: stayReview?.pricing?.tax_fee ?? 0,
      currency: stayReview?.pricing?.currency ?? booking?.currency ?? "USD",
      grand_total: stayReview?.pricing?.grand_total ?? booking?.total_price ?? 0,
    }),
    [stayReview?.pricing, booking]
  );
  const policies = Array.isArray(stayReview?.policies) ? stayReview.policies : [];
  const upsellItems = Array.isArray(stayReview?.upsell?.items) ? stayReview.upsell.items : [];

  useEffect(() => {
    setGuestDraft({
      full_name: guest?.full_name || "",
      email: guest?.email || "",
      phone: guest?.phone || "",
    });
  }, [guest?.full_name, guest?.email, guest?.phone]);

  const buildEditBookingUrl = () => {
    const params = new URLSearchParams({
      roomId: String(room?.room_type_id || ""),
      checkIn: stay?.check_in_date || "",
      checkOut: stay?.check_out_date || "",
      guests: String(stay?.num_adults || 1),
    });
    if (room?.room_id) {
      params.set("room", String(room.room_id));
    }
    return `/booking?${params.toString()}`;
  };

  const roomTitle = useMemo(() => {
    const type = room?.type ? ` · ${room.type}` : "";
    const hotel = room?.hotel_name ? ` · ${room.hotel_name}` : "";
    return `${room?.name || "Phòng"}${type}${hotel}`;
  }, [room?.hotel_name, room?.name, room?.type]);

  const specialRequestText = useMemo(() => {
    const raw = String(stay?.special_request || "").trim();
    if (!raw) {
      return "Chưa có ghi chú đặc biệt riêng. Nếu cần, bạn có thể quay lại bước trước để thêm giờ đến hoặc lưu ý cho khách sạn.";
    }
    if (/^Amenities requested:/i.test(raw)) {
      return "Ghi chú hiện tại đang được hệ thống dùng để lưu tiện ích đã chọn. Nếu muốn chỉnh ghi chú hoặc tiện ích, vui lòng quay lại bước booking.";
    }
    return raw;
  }, [stay?.special_request]);

  const handleCloseView = () => {
    if (from === "cart") {
      router.push("/cart");
      return;
    }
    router.back();
  };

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

  const handleGuestSave = async () => {
    if (!bookingId) return;
    setActionError("");
    setSavingGuest(true);
    const res = await updateBooking(bookingId, {
      guest_full_name: guestDraft.full_name,
      guest_email: guestDraft.email,
      guest_phone: guestDraft.phone,
    });
    if (res.success) {
      setEditingGuest(false);
      await reload();
    } else {
      setActionError(res.error?.message || res.error?.detail || "Không thể cập nhật thông tin khách.");
    }
    setSavingGuest(false);
  };

  const isLoading = loading || bookingLoading;
  const displayError = error || bookingError;

  if (!bookingId && !isLoading) {
    return (
      <div className="stay-details-page">
        <Navbar />
        <main style={{ maxWidth: 1100, margin: "0 auto", padding: "32px 16px" }}>
          <div style={cardStyle}>
            <div style={{ fontSize: 22, fontWeight: 700, color: "#111827" }}>Xem lại thông tin lưu trú</div>
            <div style={{ color: "#6b7280" }}>
              Thiếu thông tin đặt phòng. Vui lòng quay lại bước chọn phòng để tiếp tục.
            </div>
            <button className="primary-btn" onClick={() => router.push("/booking")} style={{ width: "fit-content" }}>
              Đi tới đặt phòng
            </button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="stay-details-page">
      <Navbar />
      <main style={{ maxWidth: 1180, margin: "0 auto", padding: "24px 16px 40px" }}>
        <div style={{ display: "grid", gap: 10, marginBottom: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start", flexWrap: "wrap" }}>
            <div style={{ display: "grid", gap: 6 }}>
              <div style={{ fontSize: 12, color: "#2563eb", fontWeight: 700, textTransform: "uppercase" }}>
                Stay Detail
              </div>
              <h1 style={{ margin: 0, fontSize: 30, color: "#111827" }}>Xem lại thông tin lưu trú</h1>
              <div style={{ color: "#6b7280", maxWidth: 760 }}>
                Kiểm tra lại thông tin phòng, khách lưu trú, dịch vụ bổ sung và tổng tiền trước khi tiếp tục sang bước thanh toán.
              </div>
            </div>
            {viewOnly ? (
              <button type="button" onClick={handleCloseView} style={sectionHeaderButtonStyle}>
                Đóng chi tiết
              </button>
            ) : null}
          </div>
          <div style={{ color: "#374151", fontSize: 14 }}>
            Mã đặt phòng: <strong>#{bookingId || "--"}</strong>
            {stay?.status ? (
              <span style={{ marginLeft: 8, color: "#6b7280" }}>· Trạng thái: {stay.status}</span>
            ) : null}
          </div>
        </div>

        {isLoading ? <div style={cardStyle}>Đang tải thông tin lưu trú...</div> : null}
        {displayError && !stay.booking_id ? (
          <div style={{ ...cardStyle, color: "#b91c1c", borderColor: "#fecaca", background: "#fff1f2" }}>
            {displayError.message || displayError.detail || "Không thể tải thông tin lưu trú."}
          </div>
        ) : null}
        {actionError ? (
          <div style={{ ...cardStyle, color: "#b91c1c", borderColor: "#fecaca", background: "#fff1f2", marginTop: 12 }}>
            {actionError}
          </div>
        ) : null}

        {!isLoading && stay.booking_id ? (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
              gap: 18,
              alignItems: "start",
              marginTop: 16,
            }}
          >
            <div style={{ display: "grid", gap: 16 }}>
              <section style={cardStyle}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
                  <div>
                    <div style={{ fontSize: 20, fontWeight: 700, color: "#111827" }}>Thông tin lưu trú</div>
                    <div style={{ fontSize: 14, color: "#6b7280", marginTop: 4 }}>
                      Đây là thông tin kỳ nghỉ hiện tại sẽ được dùng ở bước thanh toán.
                    </div>
                  </div>
                  <button type="button" style={sectionHeaderButtonStyle} onClick={() => router.push(buildEditBookingUrl())}>
                    Sửa ngày / số khách
                  </button>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
                  <div style={{ padding: 14, borderRadius: 12, background: "#f9fafb", border: "1px solid #f3f4f6" }}>
                    <div style={{ fontSize: 12, color: "#6b7280", marginBottom: 4 }}>Nhận phòng</div>
                    <div style={{ fontSize: 16, fontWeight: 700, color: "#111827" }}>{stay.check_in_date || "--"}</div>
                  </div>
                  <div style={{ padding: 14, borderRadius: 12, background: "#f9fafb", border: "1px solid #f3f4f6" }}>
                    <div style={{ fontSize: 12, color: "#6b7280", marginBottom: 4 }}>Trả phòng</div>
                    <div style={{ fontSize: 16, fontWeight: 700, color: "#111827" }}>{stay.check_out_date || "--"}</div>
                  </div>
                  <div style={{ padding: 14, borderRadius: 12, background: "#f9fafb", border: "1px solid #f3f4f6" }}>
                    <div style={{ fontSize: 12, color: "#6b7280", marginBottom: 4 }}>Số đêm</div>
                    <div style={{ fontSize: 16, fontWeight: 700, color: "#111827" }}>{stay.night_count || 1} đêm</div>
                  </div>
                  <div style={{ padding: 14, borderRadius: 12, background: "#f9fafb", border: "1px solid #f3f4f6" }}>
                    <div style={{ fontSize: 12, color: "#6b7280", marginBottom: 4 }}>Số khách</div>
                    <div style={{ fontSize: 16, fontWeight: 700, color: "#111827" }}>
                      {stay.num_adults || 0} người lớn{stay.num_children ? `, ${stay.num_children} trẻ em` : ""}
                    </div>
                  </div>
                </div>
              </section>

              <section style={cardStyle}>
                <div style={{ fontSize: 20, fontWeight: 700, color: "#111827" }}>Thông tin phòng</div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 16, alignItems: "start" }}>
                  <img
                    src={room.image || "/images/RoomsSection1.jpg"}
                    alt={room.name || "Phòng"}
                    style={{ width: "100%", height: 210, objectFit: "cover", borderRadius: 14, border: "1px solid #e5e7eb" }}
                    onError={(e) => {
                      e.currentTarget.src = "/images/RoomsSection1.jpg";
                    }}
                  />
                  <div style={{ display: "grid", gap: 10 }}>
                    <div>
                      <div style={{ fontSize: 22, fontWeight: 700, color: "#111827" }}>{room.name || "Phòng"}</div>
                      <div style={{ fontSize: 14, color: "#6b7280", marginTop: 4 }}>
                        {[room.type, room.hotel_name, room.hotel_address].filter(Boolean).join(" · ")}
                      </div>
                    </div>
                    <div style={rowStyle}>
                      <span>Loại phòng</span>
                      <strong style={{ color: "#111827" }}>{room.type || "—"}</strong>
                    </div>
                    <div style={rowStyle}>
                      <span>Số phòng</span>
                      <strong style={{ color: "#111827" }}>{room.room_number || "Sẽ xác nhận sau"}</strong>
                    </div>
                    <div style={rowStyle}>
                      <span>Sức chứa</span>
                      <strong style={{ color: "#111827" }}>
                        {room.max_adults || 0} người lớn{room.max_children ? `, ${room.max_children} trẻ em` : ""}
                      </strong>
                    </div>
                    <div style={rowStyle}>
                      <span>Bữa sáng</span>
                      <strong style={{ color: "#111827" }}>{room.breakfast_included ? "Đã bao gồm" : "Chưa bao gồm"}</strong>
                    </div>
                  </div>
                </div>
              </section>

              <section style={cardStyle}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
                  <div>
                    <div style={{ fontSize: 20, fontWeight: 700, color: "#111827" }}>Thông tin khách đặt phòng</div>
                    <div style={{ fontSize: 14, color: "#6b7280", marginTop: 4 }}>
                      Thông tin này sẽ được dùng để xác nhận lưu trú và liên hệ khi cần.
                    </div>
                  </div>
                  <button
                    type="button"
                    style={sectionHeaderButtonStyle}
                    onClick={() => {
                      setActionError("");
                      setEditingGuest((prev) => !prev);
                    }}
                  >
                    {editingGuest ? "Đóng chỉnh sửa" : "Sửa thông tin khách"}
                  </button>
                </div>
                {editingGuest ? (
                  <div style={{ display: "grid", gap: 10 }}>
                    <input
                      type="text"
                      value={guestDraft.full_name}
                      onChange={(e) => setGuestDraft((prev) => ({ ...prev, full_name: e.target.value }))}
                      placeholder="Họ và tên"
                      className="booking-input booking-input-full"
                    />
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
                      <input
                        type="email"
                        value={guestDraft.email}
                        onChange={(e) => setGuestDraft((prev) => ({ ...prev, email: e.target.value }))}
                        placeholder="Email"
                        className="booking-input booking-input-full"
                      />
                      <input
                        type="tel"
                        value={guestDraft.phone}
                        onChange={(e) => setGuestDraft((prev) => ({ ...prev, phone: e.target.value }))}
                        placeholder="Số điện thoại"
                        className="booking-input booking-input-full"
                      />
                    </div>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <button type="button" className="primary-btn" onClick={handleGuestSave} disabled={savingGuest}>
                        {savingGuest ? "Đang lưu..." : "Lưu thông tin khách"}
                      </button>
                      <button
                        type="button"
                        className="secondary-btn"
                        onClick={() => {
                          setEditingGuest(false);
                          setGuestDraft({
                            full_name: guest?.full_name || "",
                            email: guest?.email || "",
                            phone: guest?.phone || "",
                          });
                        }}
                      >
                        Hủy
                      </button>
                    </div>
                  </div>
                ) : (
                  <div style={{ display: "grid", gap: 10 }}>
                    <div style={rowStyle}>
                      <span>Họ và tên</span>
                      <strong style={{ color: "#111827" }}>{guest.full_name || "—"}</strong>
                    </div>
                    <div style={rowStyle}>
                      <span>Email</span>
                      <strong style={{ color: "#111827" }}>{guest.email || "—"}</strong>
                    </div>
                    <div style={rowStyle}>
                      <span>Số điện thoại</span>
                      <strong style={{ color: "#111827" }}>{guest.phone || "—"}</strong>
                    </div>
                  </div>
                )}
              </section>

              <section style={cardStyle}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
                  <div>
                    <div style={{ fontSize: 20, fontWeight: 700, color: "#111827" }}>Yêu cầu đặc biệt</div>
                    <div style={{ fontSize: 14, color: "#6b7280", marginTop: 4 }}>
                      Ghi chú nhận phòng, giờ đến dự kiến hoặc lưu ý thêm cho khách sạn.
                    </div>
                  </div>
                  <button type="button" style={sectionHeaderButtonStyle} onClick={() => router.push(buildEditBookingUrl())}>
                    Sửa ghi chú / tiện ích
                  </button>
                </div>
                <div style={{ fontSize: 14, color: "#374151", lineHeight: 1.6 }}>
                  {specialRequestText}
                </div>
              </section>

              <section style={cardStyle}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
                  <div>
                    <div style={{ fontSize: 20, fontWeight: 700, color: "#111827" }}>Dịch vụ bổ sung</div>
                    <div style={{ fontSize: 14, color: "#6b7280", marginTop: 4 }}>
                      Bao gồm các tiện ích đã chọn và các gợi ý thêm phù hợp với kỳ nghỉ này.
                    </div>
                  </div>
                  <button type="button" style={sectionHeaderButtonStyle} onClick={() => router.push(buildEditBookingUrl())}>
                    Sửa addon / tiện ích
                  </button>
                </div>
                <div style={{ display: "grid", gap: 10 }}>
                  {addons.length ? (
                    addons.map((item, index) => (
                      <div
                        key={`${item.addon_id || item.name}-${index}`}
                        style={{
                          border: "1px solid #e5e7eb",
                          borderRadius: 12,
                          padding: 14,
                          background: "#fafafa",
                          display: "grid",
                          gap: 6,
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                          <strong style={{ color: "#111827" }}>{translateAmenityLabel(item.name)}</strong>
                          <span style={{ color: "#111827", fontWeight: 600 }}>
                            {formatRoomPrice(item.amount ?? item.price ?? 0, item.currency || pricing.currency || "USD")}
                          </span>
                        </div>
                        <div style={{ fontSize: 13, color: "#6b7280" }}>
                          {item.type === "amenity" ? "Tiện ích chọn thêm" : "Dịch vụ bổ sung"} · SL: {item.qty || 1}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div style={{ color: "#6b7280", fontSize: 14 }}>Chưa có dịch vụ bổ sung nào được chọn.</div>
                  )}
                </div>
                {upsellItems.length ? (
                  <div style={{ display: "grid", gap: 10, marginTop: 6 }}>
                    <div style={{ fontSize: 16, fontWeight: 700, color: "#111827" }}>
                      {stayReview?.upsell?.title || "Bạn có thể cần thêm"}
                    </div>
                    <div style={{ display: "grid", gap: 10 }}>
                      {upsellItems.map((item) => (
                        <div
                          key={item.addon_id || item.name}
                          style={{
                            border: "1px solid #dbeafe",
                            background: "#f8fbff",
                            borderRadius: 12,
                            padding: 14,
                            display: "grid",
                            gap: 6,
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                            <strong style={{ color: "#111827" }}>{item.name}</strong>
                            {item.price != null ? (
                              <span style={{ color: "#111827", fontWeight: 600 }}>
                                {formatRoomPrice(item.price, item.currency || pricing.currency || "USD")}
                              </span>
                            ) : null}
                          </div>
                          <div style={{ fontSize: 13, color: "#4b5563" }}>{item.reason}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}
              </section>

              <section style={cardStyle}>
                <div style={{ fontSize: 20, fontWeight: 700, color: "#111827" }}>Chính sách lưu trú</div>
                <div style={{ display: "grid", gap: 10 }}>
                  {policies.map((policy) => (
                    <div key={policy.code || policy.title} style={{ borderBottom: "1px solid #f3f4f6", paddingBottom: 10 }}>
                      <div style={{ fontSize: 15, fontWeight: 700, color: "#111827" }}>{policy.title}</div>
                      <div style={{ fontSize: 14, color: "#4b5563", lineHeight: 1.6, marginTop: 4 }}>{policy.description}</div>
                    </div>
                  ))}
                </div>
              </section>

              <section style={cardStyle}>
                <div style={{ fontSize: 20, fontWeight: 700, color: "#111827" }}>Chi tiết giá</div>
                <div style={rowStyle}>
                  <span>Giá phòng / đêm</span>
                  <strong style={{ color: "#111827" }}>
                    {formatRoomPrice(pricing.room_price_per_night || 0, pricing.currency || "USD")}
                  </strong>
                </div>
                <div style={rowStyle}>
                  <span>Tạm tính tiền phòng</span>
                  <strong style={{ color: "#111827" }}>
                    {formatRoomPrice(pricing.room_subtotal || 0, pricing.currency || "USD")}
                  </strong>
                </div>
                <div style={rowStyle}>
                  <span>Dịch vụ bổ sung</span>
                  <strong style={{ color: "#111827" }}>
                    {formatRoomPrice(pricing.addon_subtotal || 0, pricing.currency || "USD")}
                  </strong>
                </div>
                <div style={rowStyle}>
                  <span>Thuế / phí</span>
                  <strong style={{ color: "#111827" }}>
                    {formatRoomPrice(pricing.tax_fee || 0, pricing.currency || "USD")}
                  </strong>
                </div>
                <div style={{ ...rowStyle, paddingTop: 12, borderTop: "1px solid #e5e7eb", fontSize: 16 }}>
                  <span style={{ fontWeight: 700, color: "#111827" }}>Tổng tiền</span>
                  <strong style={{ color: "#111827", fontSize: 20 }}>
                    {formatRoomPrice(pricing.grand_total || 0, pricing.currency || "USD")}
                  </strong>
                </div>
              </section>

              {!viewOnly && stay.status !== "cancelled" ? (
                <button
                  type="button"
                  onClick={handleCancel}
                  style={{
                    width: "fit-content",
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
              ) : null}
            </div>

            <div style={{ position: "sticky", top: 88, display: "grid", gap: 12 }}>
              {!viewOnly ? (
                <label
                  className="stay-agree-label"
                  style={{
                    ...cardStyle,
                    gap: 8,
                    padding: 16,
                    fontSize: 14,
                    color: "#374151",
                  }}
                >
                  <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                    <input
                      type="checkbox"
                      checked={agreeDeposit}
                      onChange={(e) => setAgreeDeposit(e.target.checked)}
                      style={{ marginTop: 4 }}
                    />
                    <span>
                      Tôi đã kiểm tra lại thông tin lưu trú và đồng ý tiếp tục sang bước thanh toán / xác nhận đặt phòng.
                    </span>
                  </div>
                </label>
              ) : null}
              <BookingSummarySticky
                room={{ ...room, currency: pricing.currency || "USD", name: room.name }}
                roomLabel={roomTitle}
                checkIn={stay.check_in_date}
                checkOut={stay.check_out_date}
                guests={(stay.num_adults || 0) + (stay.num_children || 0)}
                totalPrice={pricing.grand_total}
                currency={pricing.currency || "USD"}
                pricing={pricing}
                footnote="Bạn có thể quay lại sửa nhanh thông tin trước khi sang bước thanh toán."
                primaryActionLabel={viewOnly ? null : "Tiếp tục thanh toán"}
                onPrimaryAction={goToReview}
                primaryDisabled={!agreeDeposit || !bookingId}
                secondaryActionLabel="Quay lại chỉnh booking"
                onSecondaryAction={() => router.push(buildEditBookingUrl())}
              />
            </div>
          </div>
        ) : null}
      </main>
      <Footer />
    </div>
  );
};

export default StayDetailsPage;
