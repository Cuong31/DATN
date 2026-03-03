"use client";
import React, { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Navbar from "../../../shared/components/layout/Navbar";
import Footer from "../../../shared/components/layout/Footer";
import BookingForm from "../components/BookingForm";
import HotelBookingSummary from "../../hotel/components/HotelBookingSummary";
import { useRoom } from "../../../lib/hooks/useRooms";
import { rooms as fallbackRooms } from "../../../data/roomsData";
import { useAmenities } from "../../../lib/hooks/useAmenities";
import { createBookingSession, getAddonRecommendations, getAvailableAddons, logAddonEvent } from "../../../lib/api/addons";
import { formatRoomPrice } from "../../../lib/utils/pricing";

const BookingFormPage = () => {
  const searchParams = useSearchParams();
  const roomId = searchParams.get("roomId");
  const roomInstanceId = searchParams.get("room");
  const { room, loading, error } = useRoom(roomId);
  const fallbackRoom = fallbackRooms.find((r) => String(r.id) === String(roomId)) || fallbackRooms[0];
  const displayRoom = room || fallbackRoom;
  const { amenities: dbAmenities, loading: loadingAmenities, error: amenityError, refetch: refetchAmenities } = useAmenities();
  const [bookingSessionId, setBookingSessionId] = useState(null);
  const [selectedAddons, setSelectedAddons] = useState([]);
  const [availableAddons, setAvailableAddons] = useState([]);
  const [addonRecommendations, setAddonRecommendations] = useState([]);
  const [addonLoading, setAddonLoading] = useState(false);
  const [addonError, setAddonError] = useState(null);
  const [stayDates, setStayDates] = useState({ check_in: "", check_out: "", num_adults: 1 });
  const [formReady, setFormReady] = useState(false);
  const [showAddonModal, setShowAddonModal] = useState(false);
  const [pendingSubmit, setPendingSubmit] = useState(false);
  const [allowSubmit, setAllowSubmit] = useState(false);
  const [submitSignal, setSubmitSignal] = useState(null);
  // Chỉ dùng tiện ích phòng từ dữ liệu thật (API); fallback sample sẽ không hiển thị tiện ích phòng
  const roomAmenitiesList =
    room?.amenities_list && room.amenities_list.length > 0
      ? room.amenities_list
      : room?.room_type?.amenities_list || [];

  const tierPriority = [
    "Free Wi-Fi",
    "Air conditioning",
    "Flat-screen TV",
    "Work desk",
    "Mini bar",
    "Hair dryer",
    "Wardrobe",
    "Electric kettle",
    "Private bathroom",
    "Room service",
    "24/7 Front desk",
    "Restaurant",
    "Bar / Lounge",
    "Swimming pool",
    "Spa & Massage",
    "Gym / Fitness center",
    "Business & meeting rooms",
    "High security surveillance",
    "Private cinema room",
    "Free parking",
    "Elevator",
    "Currency exchange service",
    "Babysitting service",
  ];

  const prioritizedRoomAmenities = (() => {
    const list = Array.isArray(roomAmenitiesList) ? roomAmenitiesList : [];
    if (!room) return []; // chỉ hiển thị khi lấy từ database
    const norm = (name) => (name || "").toLowerCase().trim();
    const priorityIndex = (name) => {
      const idx = tierPriority.findIndex((n) => norm(n) === norm(name));
      return idx >= 0 ? idx : 999;
    };
    const dedupMap = new Map();
    list.forEach((am) => {
      const key = norm(am.name);
      if (key && !dedupMap.has(key)) dedupMap.set(key, am);
    });
    return Array.from(dedupMap.values()).sort(
      (a, b) => priorityIndex(a.name) - priorityIndex(b.name)
    );
  })();

  const amenityOptions = (() => {
    // Nếu chưa có dữ liệu tiện ích từ DB, không hiển thị gì để tránh dữ liệu mẫu
    if (!Array.isArray(dbAmenities) || dbAmenities.length === 0) return [];
    const roomSet = new Set(
      (roomAmenitiesList || [])
        .map((a) => (a.name || "").toLowerCase())
        .filter(Boolean)
    );
    const extras = (dbAmenities || [])
      .filter((a) => {
        if (!a || !a.name) return false;
        const nameLower = a.name.toLowerCase();
        // Loại bỏ hoàn toàn những tiện ích đã có ở phòng/room type
        return !roomSet.has(nameLower);
      })
      .map((a) => a.name.trim());
    return Array.from(new Set(extras)).sort((a, b) => a.localeCompare(b));
  })();

  const formatAddonPrice = (price, currency) => {
    const value = Number(price || 0);
    if (!Number.isFinite(value)) return "--";
    const code = currency || "VND";
    if (code === "VND") {
      return new Intl.NumberFormat("vi-VN").format(value) + "đ";
    }
    try {
      return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: code,
        maximumFractionDigits: 2,
      }).format(value);
    } catch (err) {
      return `${value} ${code}`;
    }
  };

  useEffect(() => {
    const initSession = async () => {
      if (!roomId || bookingSessionId) return;
      const payload = {
        room_type_id: Number(roomId),
        room_id: roomInstanceId ? Number(roomInstanceId) : null,
      };
      const res = await createBookingSession(payload);
      if (res.success) {
        setBookingSessionId(res.data.session_id);
      }
    };
    initSession();
  }, [roomId, roomInstanceId, bookingSessionId]);

  useEffect(() => {
    const loadAddons = async () => {
      if (!bookingSessionId || !roomId) return;
      setAddonLoading(true);
      setAddonError(null);
      const params = {
        room_type_id: roomId,
        session_id: bookingSessionId,
        check_in_date: stayDates.check_in || undefined,
        check_out_date: stayDates.check_out || undefined,
        num_adults: stayDates.num_adults || undefined,
      };
      const availableRes = await getAvailableAddons(params);
      if (availableRes.success) {
        setAvailableAddons(availableRes.data || []);
      } else {
        setAddonError(availableRes.error);
      }
      const selectedIds = selectedAddons.map((a) => a.addon_id).join(",");
      const recoRes = await getAddonRecommendations({
        room_type_id: roomId,
        session_id: bookingSessionId,
        selected: selectedIds || undefined,
        check_out_date: stayDates.check_out || undefined,
      });
      if (recoRes.success) {
        setAddonRecommendations(recoRes.data?.recommendations || []);
      }
      setAddonLoading(false);
    };
    loadAddons();
  }, [bookingSessionId, roomId, stayDates, selectedAddons]);

  useEffect(() => {
    if (!showAddonModal) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow || "";
    };
  }, [showAddonModal]);

  const toggleAddon = async (addon) => {
    if (!bookingSessionId || !addon) return;
    const exists = selectedAddons.find((a) => a.addon_id === addon.id);
    const next = exists
      ? selectedAddons.filter((a) => a.addon_id !== addon.id)
      : [...selectedAddons, { addon_id: addon.id, qty: 1 }];
    setSelectedAddons(next);
    await logAddonEvent({
      session_id: bookingSessionId,
      addon_id: addon.id,
      event_type: exists ? "addon_unselect" : "addon_select",
      room_type_id: Number(roomId),
      room_id: roomInstanceId ? Number(roomInstanceId) : null,
      check_in_date: stayDates.check_in || null,
      check_out_date: stayDates.check_out || null,
        num_adults: stayDates.num_adults || 1,
      num_children: 0,
    });
  };

  return (
    <div className="booking-page">
      <Navbar />

      <main className="booking-main">
        <div className="booking-card">
          <div className="booking-card-header">
            <div className="booking-hotel-info" style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <h2 className="booking-hotel-name">
                {loading ? "Đang tải..." : displayRoom?.name || "Phòng tiêu chuẩn"}
              </h2>
              {!loading && (
                <div style={{ display: "flex", flexDirection: "column", gap: 6, color: "#374151", fontSize: 14 }}>
                  <span>
                    Giá phòng: {formatRoomPrice(displayRoom?.base_price || displayRoom?.price, displayRoom?.currency)}
                  </span>
                  {displayRoom?.price_delta ? (
                    <span>
                      Phụ thu {displayRoom?.feature || displayRoom?.view || "bổ sung"}: +{formatRoomPrice(displayRoom.price_delta, displayRoom?.currency)} (đã cộng vào giá hiển thị)
                    </span>
                  ) : null}
                  {prioritizedRoomAmenities.length > 0 && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 4, marginTop: 4 }}>
                      <span style={{ fontWeight: 600, color: "#111827" }}>
                        Tiện ích nổi bật (theo cấp bậc phòng):
                      </span>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        {prioritizedRoomAmenities.slice(0, 8).map((am) => (
                          <span
                            key={am.amenity_id || am.name}
                            style={{
                              padding: "4px 8px",
                              borderRadius: 999,
                              border: "1px solid #e5e7eb",
                              background: "#f3f4f6",
                              fontSize: 13,
                            }}
                          >
                            {am.name}
                          </span>
                        ))}
                        {prioritizedRoomAmenities.length > 8 && (
                          <span style={{ fontSize: 13, color: "#6b7280" }}>
                            +{prioritizedRoomAmenities.length - 8} tiện ích khác
                          </span>
                        )}
                      </div>
                    </div>
                  )}
              </div>
              )}
            </div>
          </div>

          <div className="booking-card-body">
            <div className="booking-left">
              <div style={{ marginBottom: 16, color: "#6b7280", fontSize: 13 }}>
                Tiện ích gợi ý sẽ hiển thị sau khi bạn nhập đầy đủ thông tin đặt phòng.
              </div>

              <BookingForm
                roomId={roomId}
                room={displayRoom}
                amenityOptions={amenityOptions}
                amenityLoading={loadingAmenities}
                amenityError={amenityError}
                onReloadAmenities={refetchAmenities}
                bookingSessionId={bookingSessionId}
                selectedAddons={selectedAddons}
                onStayDatesChange={setStayDates}
                onFormStateChange={(state) => {
                  setFormReady(state.isComplete);
                }}
                onBeforeSubmit={() => {
                  if (!formReady) return true;
                  if (!allowSubmit) {
                    setShowAddonModal(true);
                    setPendingSubmit(true);
                    return false;
                  }
                  return true;
                }}
                submitSignal={submitSignal}
              />
            </div>
            <aside className="booking-right">
              <HotelBookingSummary roomId={roomId} room={displayRoom} />
            </aside>
          </div>
        </div>
      </main>

      {showAddonModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.35)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
          onClick={() => setShowAddonModal(false)}
        >
          <div
            style={{
              background: "#fff",
              borderRadius: 12,
              padding: 16,
              width: "100%",
              maxWidth: 720,
              maxHeight: "85vh",
              overflow: "auto",
              boxShadow: "0 18px 50px rgba(0,0,0,0.2)",
              position: "relative",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                setShowAddonModal(false);
                setPendingSubmit(false);
              }}
              aria-label="Đóng"
              style={{
                position: "absolute",
                top: 10,
                right: 10,
                border: "none",
                background: "transparent",
                fontSize: 20,
                cursor: "pointer",
                color: "#6b7280",
              }}
            >
              ×
            </button>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0 }}>Tiện ích gợi ý theo hành vi</h3>
            </div>
            <div style={{ marginTop: 12 }}>
              {addonLoading && <div style={{ color: "#6b7280", fontSize: 13 }}>Đang tải tiện ích...</div>}
              {addonError && (
                <div style={{ color: "red", fontSize: 13 }}>
                  {addonError.message || addonError.detail || "Không tải được tiện ích"}
                </div>
              )}
              {addonRecommendations.length > 0 ? (
                <div style={{ display: "grid", gap: 8 }}>
                  {addonRecommendations.map((rec) => {
                    const addon = rec.addon;
                    const selected = selectedAddons.some((a) => a.addon_id === addon.id);
                    return (
                      <label
                        key={`rec-${addon.id}`}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          padding: "10px 12px",
                          border: "1px solid #e5e7eb",
                          borderRadius: 8,
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 600 }}>{addon.name}</div>
                          <div style={{ fontSize: 13, color: "#6b7280" }}>{addon.type}</div>
                        </div>
                          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                            <div style={{ fontWeight: 600 }}>
                              {formatAddonPrice(addon.price, addon.currency)}
                            </div>
                          <input
                            type="checkbox"
                            checked={selected}
                            onChange={() => toggleAddon(addon)}
                          />
                        </div>
                      </label>
                    );
                  })}
                </div>
              ) : (
                <div style={{ color: "#6b7280", fontSize: 13 }}>
                  Chưa có gợi ý tiện ích cho phòng này.
                </div>
              )}
            </div>

            <div style={{ marginTop: 18, marginBottom: 70 }}>
              <h4 style={{ marginBottom: 8 }}>Các tiện ích nổi bật</h4>
              <div style={{ display: "grid", gap: 8 }}>
                {availableAddons.map((item) => {
                  const addon = item.addon;
                  const selected = selectedAddons.some((a) => a.addon_id === addon.id);
                  return (
                    <label
                      key={`avail-${addon.id}`}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "10px 12px",
                        border: "1px solid #e5e7eb",
                        borderRadius: 8,
                        opacity: item.available ? 1 : 0.5,
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 600 }}>{addon.name}</div>
                        <div style={{ fontSize: 13, color: "#6b7280" }}>
                          {addon.type} · {item.inventory_type}
                          {typeof item.remaining === "number" ? ` · Còn ${item.remaining}` : ""}
                        </div>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div style={{ fontWeight: 600 }}>
                          {formatAddonPrice(addon.price, addon.currency)}
                        </div>
                        <input
                          type="checkbox"
                          checked={selected}
                          disabled={!item.available}
                          onChange={() => toggleAddon(addon)}
                        />
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            <div
              style={{
                position: "sticky",
                bottom: 0,
                display: "flex",
                justifyContent: "flex-end",
                gap: 10,
                marginTop: 16,
                borderTop: "1px solid #e5e7eb",
                paddingTop: 12,
                paddingBottom: 4,
                background: "#fff",
                boxShadow: "0 -8px 12px rgba(0,0,0,0.04)",
              }}
            >
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  setShowAddonModal(false);
                  setAllowSubmit(true);
                  if (pendingSubmit) {
                    setPendingSubmit(false);
                    setSubmitSignal(Date.now());
                  }
                }}
                style={{
                  padding: "8px 14px",
                  borderRadius: 8,
                  border: "1px solid #e5e7eb",
                  background: "#fff",
                  cursor: "pointer",
                  fontWeight: 600,
                }}
              >
                Không chọn
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  setShowAddonModal(false);
                  setAllowSubmit(true);
                  if (pendingSubmit) {
                    setPendingSubmit(false);
                    setSubmitSignal(Date.now());
                  }
                }}
                style={{
                  padding: "8px 14px",
                  borderRadius: 8,
                  border: "1px solid #2563eb",
                  background: "#2563eb",
                  color: "#fff",
                  cursor: "pointer",
                  fontWeight: 600,
                }}
              >
                Xác nhận
              </button>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
};

export default BookingFormPage;
