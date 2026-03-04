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
import { translateAmenityLabel } from "../../../lib/utils/amenityI18n";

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
  const [recommendationClusterId, setRecommendationClusterId] = useState(null);
  const [addonLoading, setAddonLoading] = useState(false);
  const [addonError, setAddonError] = useState(null);
  const [stayDates, setStayDates] = useState({ check_in: "", check_out: "", num_adults: 1 });
  const [formReady, setFormReady] = useState(false);
  const [amenitySurchargeVnd, setAmenitySurchargeVnd] = useState(0);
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

  const normalizeText = (value) =>
    String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();

  const personalizedAmenitySuggestions = (() => {
    if (recommendationClusterId === 6) {
      return ["Air conditioning", "Free Wi-Fi", "Room service"];
    }
    if (!Array.isArray(addonRecommendations) || addonRecommendations.length === 0) return [];
    const optionsPool = [
      ...(Array.isArray(amenityOptions) ? amenityOptions : []),
      ...addonRecommendations
        .map((rec) => rec?.addon?.name)
        .filter(Boolean),
    ];
    const normalizedPool = Array.from(new Set(optionsPool));
    if (normalizedPool.length === 0) return [];
    const used = new Set();
    const matched = [];
    addonRecommendations.forEach((rec) => {
      const recoName = rec?.addon?.name;
      if (!recoName) return;
      const recoNorm = normalizeText(recoName);
      const candidate = normalizedPool.find((am) => {
        const amNorm = normalizeText(am);
        return amNorm === recoNorm || amNorm.includes(recoNorm) || recoNorm.includes(amNorm);
      });
      if (candidate && !used.has(candidate)) {
        used.add(candidate);
        matched.push(candidate);
      }
    });
    return matched.slice(0, 5);
  })();

  const amenityOptionsWithSuggestions = (() => {
    const merged = [
      ...(Array.isArray(amenityOptions) ? amenityOptions : []),
      ...personalizedAmenitySuggestions,
    ];
    return Array.from(new Set(merged));
  })();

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
        setRecommendationClusterId(
          Number.isFinite(Number(recoRes.data?.cluster_id))
            ? Number(recoRes.data?.cluster_id)
            : null
        );
      } else {
        setRecommendationClusterId(null);
      }
      setAddonLoading(false);
    };
    loadAddons();
  }, [bookingSessionId, roomId, stayDates, selectedAddons]);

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
                            {translateAmenityLabel(am.name)}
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
                amenityOptions={amenityOptionsWithSuggestions}
                amenityLoading={loadingAmenities}
                amenityError={amenityError}
                onReloadAmenities={refetchAmenities}
                bookingSessionId={bookingSessionId}
                selectedAddons={selectedAddons}
                onStayDatesChange={setStayDates}
                onFormStateChange={(state) => {
                  setFormReady(state.isComplete);
                  setAmenitySurchargeVnd(Number(state?.amenityTotalVnd || 0));
                }}
                canOpenServiceSuggestions={Boolean(bookingSessionId)}
                personalizedAmenitySuggestions={personalizedAmenitySuggestions}
              />
            </div>
            <aside className="booking-right">
              <HotelBookingSummary
                roomId={roomId}
                room={displayRoom}
                amenitySurchargeVnd={amenitySurchargeVnd}
              />
            </aside>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default BookingFormPage;
