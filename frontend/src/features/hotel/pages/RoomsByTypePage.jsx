"use client";
import React, { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Navbar from "../../../shared/components/layout/Navbar";
import Footer from "../../../shared/components/layout/Footer";
import { useRooms, useRoomsByType } from "../../../lib/hooks/useRooms";
import { rooms as fallbackRooms } from "../../../data/roomsData";
import RoomCard from "../../home/components/RoomCard";
import { computeDisplayPrice, formatRoomPrice, sanitizeSurchargeLabel } from "../../../lib/utils/pricing";
import { useAuth } from "../../../lib/hooks/useAuth";
import { isAuthenticated } from "../../../lib/api/auth";

const RoomsByTypePage = ({ roomTypeId }) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { authenticated } = useAuth();
  const [selectedRoomId, setSelectedRoomId] = useState(null);
  const [sort, setSort] = useState("priceAsc");
  const checkInParam = searchParams.get("checkIn") || "";
  const checkOutParam = searchParams.get("checkOut") || "";
  const guestsParam = searchParams.get("guests") || "";
  const searchContext = useMemo(
    () => ({
      checkIn: checkInParam,
      checkOut: checkOutParam,
      guests: guestsParam ? Number(guestsParam) : undefined,
    }),
    [checkInParam, checkOutParam, guestsParam]
  );

  // Fetch physical rooms by type from API (preferred)
  const {
    rooms: apiRoomsByType,
    loading: loadingByType,
    error: errorByType,
  } = useRoomsByType(roomTypeId);

  // Fetch all rooms once; filter client-side by type/id as a fallback
  const {
    rooms: apiRooms,
    loading: loadingAll,
    error: errorAll,
  } = useRooms();

  const displayRooms = useMemo(() => {
    let rooms = [];
    // Ưu tiên dữ liệu phòng thực tế theo room type; nếu rỗng nghĩa là không còn phòng trống
    if (Array.isArray(apiRoomsByType)) {
      rooms = apiRoomsByType;
    } else if (errorByType && Array.isArray(apiRooms) && apiRooms.length > 0) {
      // fallback sang danh sách all rooms chỉ khi call roomsByType lỗi
      rooms = apiRooms.filter(
        (r) => String(r.room_type_id || r.id) === String(roomTypeId)
      );
    } else if (errorByType || errorAll) {
      // fallback mẫu chỉ khi cả hai nguồn API lỗi
      rooms = fallbackRooms.filter(
        (r) => String(r.id) === String(roomTypeId)
      );
    } else {
      rooms = [];
    }
    const onlyAvailable = rooms.filter((r) => !r.status || r.status === "available");
    const sorted = [...onlyAvailable].sort((a, b) => {
      const pa = computeDisplayPrice(a) || 0;
      const pb = computeDisplayPrice(b) || 0;
      if (sort === "priceAsc") return pa - pb;
      if (sort === "priceDesc") return pb - pa;
      if (sort === "name") return (a.name || "").localeCompare(b.name || "");
      return 0;
    });
    return sorted;
  }, [apiRoomsByType, apiRooms, roomTypeId, sort]);

  const imagePool = useMemo(
    () => [
      "/images/standardroom1.jpg",
      "/images/standardroom2.jpg",
      "/images/standardroom3.jpg",
      "/images/standardroom4.jpg",
      "/images/superiorroom1.jpg",
      "/images/superiorroom2.jpg",
      "/images/superiorroom3.jpg",
      "/images/superiorroom4.jpg",
      "/images/deluxeroom1.jpg",
      "/images/deluxeroom2.jpg",
      "/images/deluxeroom3.jpg",
      "/images/deluxeroom4.jpg",
      "/images/deluxetwinroom1.jpg",
      "/images/deluxetwinroom2.jpg",
      "/images/deluxetwinroom3.jpg",
      "/images/deluxetwinroom4.jpg",
      "/images/executiveroom1.jpg",
      "/images/executiveroom2.jpg",
      "/images/executiveroom3.jpg",
      "/images/executiveroom4.jpg",
      "/images/familyroom1.jpg",
      "/images/familyroom2.jpg",
      "/images/familyroom3.jpg",
      "/images/familyroom4.jpg",
      "/images/suiteroom1.jpg",
      "/images/suiteroom2.jpg",
      "/images/suiteroom3.jpg",
      "/images/presidentsuite1.jpg",
      "/images/presidentsuite2.jpg",
      "/images/presidentsuite3.jpg",
    ],
    []
  );

  const roomsWithImages = useMemo(() => {
    return displayRooms.map((room, idx) => {
      const key = Number(room.room_id || room.id || idx);
      const imageIndex = Number.isFinite(key)
        ? key % imagePool.length
        : idx % imagePool.length;
      return {
        ...room,
        main_image: imagePool[imageIndex],
      };
    });
  }, [displayRooms, imagePool]);

  const handleBack = () => router.back();
  const handleBookRoom = (room) => {
    const roomTypeId =
      room.room_type_id ||
      room.room_type?.room_type_id ||
      room.room_type?.id ||
      room.id;
    const roomInstanceId = room.room_id || room.id;
    const bookingParams = new URLSearchParams({
      roomId: String(roomTypeId),
      price: String(computeDisplayPrice(room)),
    });
    if (roomInstanceId) {
      bookingParams.set("room", String(roomInstanceId));
    }
    if (checkInParam) {
      bookingParams.set("checkIn", checkInParam);
    }
    if (checkOutParam) {
      bookingParams.set("checkOut", checkOutParam);
    }
    if (guestsParam) {
      bookingParams.set("guests", guestsParam);
    }
    const bookingUrl = `/booking?${bookingParams.toString()}`;
    const loggedIn = authenticated || isAuthenticated();
    if (!loggedIn) {
      router.push(`/login?redirect=${encodeURIComponent(bookingUrl)}`);
      return;
    }
    router.push(bookingUrl);
  };

  const loading = loadingByType || loadingAll;
  const error = errorByType || errorAll;

  const selectedRoom = useMemo(
    () =>
      roomsWithImages.find((r) => (r.room_id || r.id) === selectedRoomId) ||
      roomsWithImages[0],
    [roomsWithImages, selectedRoomId]
  );
  const headerName =
    roomsWithImages[0]?.room_type?.name ||
    roomsWithImages[0]?.name ||
    (selectedRoom?.room_type?.name || selectedRoom?.name) ||
    `loại #${roomTypeId}`;
  const selectedDeltaLabel = sanitizeSurchargeLabel(
    selectedRoom?.feature || selectedRoom?.view || "bổ sung"
  ) || "bổ sung";

  return (
    <div className="rooms-by-type-page">
      <Navbar />

      <main
        style={{
          maxWidth: "1100px",
          margin: "0 auto",
          padding: "24px 16px 40px",
          display: "flex",
          flexDirection: "column",
          gap: 16,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <div>
            <h2 style={{ fontSize: 24, fontWeight: 700, marginBottom: 6 }}>
              Phòng cho {headerName}
            </h2>
            <p style={{ color: "#4b5563" }}>
              Chọn phòng trống thuộc loại này để đặt ngay.
            </p>
          </div>
          <div
            style={{
              display: "flex",
              gap: 8,
              alignItems: "center",
              flexWrap: "wrap",
            }}
          >
            <label style={{ fontSize: 14, color: "#4b5563" }}>Sắp xếp:</label>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              style={{
                padding: "6px 10px",
                borderRadius: 8,
                border: "1px solid #e5e7eb",
              }}
            >
              <option value="priceAsc">Giá thấp đến cao</option>
              <option value="priceDesc">Giá cao đến thấp</option>
              <option value="name">Tên phòng</option>
            </select>
            <button
              type="button"
              onClick={handleBack}
              style={{
                padding: "10px 14px",
                borderRadius: 8,
                border: "1px solid #e5e7eb",
                background: "#fff",
                cursor: "pointer",
              }}
            >
              ← Quay lại
            </button>
          </div>
        </div>

        {loading && <p>Đang tải phòng...</p>}

        {displayRooms.length === 0 && !loadingAll && (
          <p style={{ color: "#4b5563" }}>
            {error
              ? error.message || "Không tải được danh sách phòng."
              : "Chưa có phòng trống cho loại này."}
          </p>
        )}

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "2fr 1fr",
            gap: 16,
          }}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
              gap: 16,
            }}
          >
            {roomsWithImages.map((room) => (
              <RoomCard
                key={room.room_id || room.id}
                room={room}
                showBookButton={false}
                showViewButton={false}
                cardClickable={false}
                searchContext={searchContext}
                onSelect={() => setSelectedRoomId(room.room_id || room.id)}
                selected={
                  (room.room_id || room.id) ===
                  (selectedRoom?.room_id || selectedRoom?.id)
                }
              />
            ))}
          </div>

          <aside
            style={{
              position: "sticky",
              top: 80,
              alignSelf: "start",
              border: "1px solid #e5e7eb",
              borderRadius: 12,
              padding: 16,
              background: "#fff",
              boxShadow: "0 10px 30px rgba(0,0,0,0.05)",
              minHeight: 200,
            }}
          >
            <h4 style={{ marginBottom: 8, fontSize: 16, fontWeight: 700 }}>
              Phòng đã chọn
            </h4>
            {selectedRoom ? (
              <>
                <div style={{ fontWeight: 600 }}>{selectedRoom.name}</div>
                <div style={{ color: "#4b5563", marginTop: 4 }}>
                  Giá: {formatRoomPrice(computeDisplayPrice(selectedRoom), selectedRoom?.currency)}/đêm
                </div>
                {selectedRoom.price_delta ? (
                  <div style={{ color: "#4b5563", marginTop: 4, fontSize: 13 }}>
                    Phụ thu {selectedDeltaLabel}: +{formatRoomPrice(selectedRoom.price_delta, selectedRoom?.currency)} (đã cộng)
                  </div>
                ) : null}
                <div style={{ color: "#4b5563", marginTop: 4 }}>
                  Số khách: 👤 {selectedRoom.max_adults || 2}
                </div>
                <button
                  style={{
                    marginTop: 12,
                    width: "100%",
                    padding: "12px",
                    background: "#2563eb",
                    color: "#fff",
                    border: "none",
                    borderRadius: 8,
                    cursor: "pointer",
                    fontWeight: 600,
                  }}
                  onClick={() => handleBookRoom(selectedRoom)}
                >
                  Đặt phòng này
                </button>
              </>
            ) : (
              <p style={{ color: "#6b7280" }}>Chọn một phòng để đặt.</p>
            )}
          </aside>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default RoomsByTypePage;

