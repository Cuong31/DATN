"use client";
import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Navbar from "../../../shared/components/layout/Navbar";
import Footer from "../../../shared/components/layout/Footer";
import BookingForm from "../components/BookingForm";
import HotelBookingSummary from "../../hotel/components/HotelBookingSummary";
import { useRoom } from "../../../lib/hooks/useRooms";
import { rooms as fallbackRooms } from "../../../data/roomsData";
import { useAmenities } from "../../../lib/hooks/useAmenities";
import { createBookingSession, getAddonRecommendations, listAddons } from "../../../lib/api/addons";
import { convertToVnd, formatRoomPrice, sanitizeSurchargeLabel } from "../../../lib/utils/pricing";
import { translateAmenityLabel } from "../../../lib/utils/amenityI18n";

const BookingFormPage = () => {
  const searchParams = useSearchParams();
  const roomId = searchParams.get("roomId");
  const roomInstanceId = searchParams.get("room");
  const { room, loading } = useRoom(roomId);
  const fallbackRoom = fallbackRooms.find((r) => String(r.id) === String(roomId)) || fallbackRooms[0];
  const displayRoom = room || fallbackRoom;
  const { amenities: dbAmenities, loading: loadingAmenities, error: amenityError, refetch: refetchAmenities } = useAmenities();
  const [bookingSessionId, setBookingSessionId] = useState(null);
  const [selectedAddons, setSelectedAddons] = useState([]);
  const [addonServiceOptions, setAddonServiceOptions] = useState([]);
  const [addonCatalogRows, setAddonCatalogRows] = useState([]);
  const [recommendationPreview, setRecommendationPreview] = useState(null);
  const [amenitySurchargeVnd, setAmenitySurchargeVnd] = useState(0);
  const [bookingFormState, setBookingFormState] = useState(null);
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

  const normalizeText = (value) =>
    String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();

  const baseAmenityOptions = useMemo(() => {
    const roomSet = new Set(
      (roomAmenitiesList || [])
        .map((a) => (a.name || "").toLowerCase())
        .filter(Boolean)
    );
    const amenityExtras = (dbAmenities || [])
      .filter((a) => {
        if (!a || !a.name) return false;
        const nameLower = a.name.toLowerCase();
        // Loại bỏ hoàn toàn những tiện ích đã có ở phòng/room type
        return !roomSet.has(nameLower);
      })
      .map((a) => a.name.trim());
    const addonExtras = (addonServiceOptions || [])
      .map((name) => String(name || "").trim())
      .filter(Boolean)
      .filter((name) => !roomSet.has(name.toLowerCase()));
    return Array.from(new Set([...amenityExtras, ...addonExtras])).sort((a, b) =>
      a.localeCompare(b)
    );
  }, [dbAmenities, roomAmenitiesList, addonServiceOptions]);
  const recommendationAmenityOptions = useMemo(
    () =>
      (recommendationPreview?.recommendations || [])
        .map((item) => String(item?.name || "").trim())
        .filter(Boolean),
    [recommendationPreview]
  );
  const amenityOptions = useMemo(
    () => Array.from(new Set([...(baseAmenityOptions || []), ...recommendationAmenityOptions])),
    [baseAmenityOptions, recommendationAmenityOptions]
  );
  const amenityPriceMap = useMemo(() => {
    const map = {};
    (addonCatalogRows || []).forEach((item) => {
      const name = String(item?.name || "").trim();
      if (!name) return;
      const key = normalizeText(name);
      const priceVnd = Number(convertToVnd(item?.price || 0, item?.currency || "VND") || 0);
      if (!Number.isFinite(priceVnd)) return;
      if (!map[key] || priceVnd > map[key]) {
        map[key] = priceVnd;
      }
    });
    const namedMap = {};
    (amenityOptions || []).forEach((name) => {
      const key = normalizeText(name);
      namedMap[name] = Number(map[key] || 0);
    });
    (recommendationPreview?.recommendations || []).forEach((item) => {
      const name = String(item?.name || "").trim();
      if (!name) return;
      const recoPriceVnd = Number(convertToVnd(item?.price || 0, item?.currency || "VND") || 0);
      if (!Number.isFinite(recoPriceVnd)) return;
      if (!namedMap[name] || recoPriceVnd > namedMap[name]) {
        namedMap[name] = recoPriceVnd;
      }
    });
    return namedMap;
  }, [addonCatalogRows, amenityOptions, recommendationPreview]);
  const surchargeLabel = sanitizeSurchargeLabel(
    displayRoom?.feature || displayRoom?.view || "bổ sung"
  ) || "bổ sung";

  const selectedAddonDetails = useMemo(() => {
    const recommendationItems = recommendationPreview?.recommendations || [];
    return (selectedAddons || [])
      .map((selectedItem) => {
        const detail =
          recommendationItems.find(
            (item) => Number(item?.addon_id) === Number(selectedItem?.addon_id)
          ) || null;
        return {
          addon_id: selectedItem?.addon_id,
          qty: Number(selectedItem?.qty || 1),
          name: detail?.name || `Dịch vụ #${selectedItem?.addon_id}`,
          price: Number(detail?.price || 0),
          currency: detail?.currency || "VND",
          reason: detail?.reason || "",
        };
      })
      .filter((item) => item.addon_id);
  }, [selectedAddons, recommendationPreview]);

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
    const loadAddonCatalog = async () => {
      const res = await listAddons();
      if (!res.success) return;
      const rows = Array.isArray(res.data) ? res.data : res.data?.results || [];
      const names = rows.map((item) => item?.name).filter(Boolean);
      setAddonServiceOptions(Array.from(new Set(names)));
      setAddonCatalogRows(rows);
    };
    loadAddonCatalog();
  }, []);

  const mapRecoToAmenityPool = (recoList, pool) => {
    const normalizedPool = Array.from(new Set(Array.isArray(pool) ? pool : []));
    const used = new Set();
    const matched = [];
    (recoList || []).forEach((rec) => {
      const recoName = rec?.addon?.name;
      if (!recoName) return;
      const recoNorm = normalizeText(recoName);
      const recoViNorm = normalizeText(translateAmenityLabel(recoName));
      const candidate = normalizedPool.find((am) => {
        const amNorm = normalizeText(am);
        const amViNorm = normalizeText(translateAmenityLabel(am));
        return (
          amNorm === recoNorm ||
          amViNorm === recoNorm ||
          amNorm === recoViNorm ||
          amViNorm === recoViNorm ||
          amNorm.includes(recoNorm) ||
          recoNorm.includes(amNorm) ||
          amViNorm.includes(recoNorm) ||
          recoNorm.includes(amViNorm) ||
          amNorm.includes(recoViNorm) ||
          recoViNorm.includes(amNorm) ||
          amViNorm.includes(recoViNorm) ||
          recoViNorm.includes(amViNorm)
        );
      });
      if (candidate && !used.has(candidate)) {
        used.add(candidate);
        matched.push(candidate);
      }
    });
    return matched;
  };

  const handleRequestServiceSuggestions = async (formState) => {
    if (!bookingSessionId || !roomId) {
      return {
        suggestions: [],
        message: "Phiên đặt phòng chưa sẵn sàng để gợi ý dịch vụ.",
      };
    }
    const guests = Number(formState?.guests || 1);

    const requestParams = {
      room_type_id: roomId,
      session_id: bookingSessionId,
      check_in_date: formState?.check_in || undefined,
      check_out_date: formState?.check_out || undefined,
      num_adults: guests,
      num_children: 0,
    };

    const recoRes = await getAddonRecommendations({
      ...requestParams,
      realtime: 1,
      guest_email: formState?.email || undefined,
      selected: selectedAddons.map((item) => item.addon_id).join(",") || undefined,
    });
    const recoList = recoRes.success ? recoRes.data?.recommendations || [] : [];
    const topRecommendations = (recoList || []).slice(0, 3);
    // Keep selected amenities strictly aligned with the 3 items displayed in preview.
    // Use recommendation names directly so first click can still auto-tick before UI list re-renders.
    const modelSuggestions = Array.from(
      new Set(
        topRecommendations
          .map((rec) => String(rec?.addon?.name || "").trim())
          .filter(Boolean)
      )
    ).slice(0, 3);
    const mappedSelectedAddons = topRecommendations
      .map((rec) => rec?.addon?.addon_id || rec?.addon?.id)
      .filter(Boolean)
      .map((addonId) => ({ addon_id: addonId, qty: 1 }));
    setSelectedAddons(mappedSelectedAddons);
    const displayClusterName =
      (recoRes.success && recoRes.data?.cluster_name) ||
      "Khách có nhu cầu tương tự";
    const displayClusterDescription =
      (recoRes.success && recoRes.data?.cluster_description) ||
      "Các dịch vụ dưới đây được chọn lọc từ những booking có nhu cầu tương tự với bạn.";
    setRecommendationPreview({
      cluster_name: displayClusterName,
      cluster_description: displayClusterDescription,
      recommendations: topRecommendations.map((rec) => ({
        addon_id: rec?.addon?.addon_id || rec?.addon?.id,
        name: rec?.addon?.name,
        price: rec?.addon?.price,
        currency: rec?.addon?.currency,
        reason: rec?.reason || "Được nhiều khách có nhu cầu tương tự lựa chọn.",
        popularity_percent: rec?.popularity_percent,
      })),
      reasons: recoRes.success ? recoRes.data?.reasons || [] : [],
      insights: recoRes.success ? recoRes.data?.insights || [] : [],
    });

    return {
      suggestions: modelSuggestions,
      message: recoList.length
        ? "Đã cập nhật gợi ý theo nhóm khách phù hợp."
        : "Chưa có đủ dữ liệu để gợi ý dịch vụ lúc này.",
      recommendationPreview: {
        cluster_name: displayClusterName,
        cluster_description: displayClusterDescription,
        recommendations: topRecommendations.map((rec) => ({
          addon_id: rec?.addon?.addon_id || rec?.addon?.id,
          name: rec?.addon?.name,
          price: rec?.addon?.price,
          currency: rec?.addon?.currency,
          reason: rec?.reason || "Được nhiều khách có nhu cầu tương tự lựa chọn.",
          popularity_percent: rec?.popularity_percent,
        })),
        reasons: recoRes.success ? recoRes.data?.reasons || [] : [],
        insights: recoRes.success ? recoRes.data?.insights || [] : [],
      },
    };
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
                      Phụ thu {surchargeLabel}: +{formatRoomPrice(displayRoom.price_delta, displayRoom?.currency)} (đã cộng vào giá hiển thị)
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
                amenityOptions={amenityOptions}
                amenityPriceMap={amenityPriceMap}
                amenityLoading={loadingAmenities}
                amenityError={amenityError}
                onReloadAmenities={refetchAmenities}
                bookingSessionId={bookingSessionId}
                selectedAddons={selectedAddons}
                onFormStateChange={(state) => {
                  setAmenitySurchargeVnd(Number(state?.amenityTotalVnd || 0));
                  setBookingFormState(state?.data || null);
                }}
                canOpenServiceSuggestions={Boolean(bookingSessionId)}
                recommendationPreview={recommendationPreview}
                onRequestServiceSuggestions={handleRequestServiceSuggestions}
              />
            </div>
            <aside className="booking-right">
              <HotelBookingSummary
                roomId={roomId}
                room={displayRoom}
                formState={bookingFormState}
                selectedAddonDetails={selectedAddonDetails}
                recommendationPreview={recommendationPreview}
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
