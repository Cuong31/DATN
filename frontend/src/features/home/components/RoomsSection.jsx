"use client";
import React, { useMemo } from "react";
import RoomCard from "./RoomCard";
import { useRooms } from "../../../lib/hooks/useRooms";
import { rooms as fallbackRoomsData } from "../../../data/roomsData";

const RoomsSection = ({
  nameFilter = "",
  selectedFeatures = [],
  selectedTypes = [],
  guestFilter = 1,
  searchContext = null,
}) => {
  const roomQueryParams = useMemo(
    () => ({
      ...(searchContext?.checkIn ? { check_in: searchContext.checkIn } : {}),
      ...(searchContext?.checkOut ? { check_out: searchContext.checkOut } : {}),
      ...(guestFilter ? { guests: guestFilter } : {}),
    }),
    [searchContext?.checkIn, searchContext?.checkOut, guestFilter]
  );
  const { rooms, loading, error } = useRooms(roomQueryParams);

  // Chỉ fallback sang data mẫu khi gọi API lỗi; nếu API trả rỗng thì không hiển thị
  const displayRoomsRaw =
    rooms.length > 0 ? rooms : error ? fallbackRoomsData : [];
  // Chỉ hiển thị phòng còn trống (status available) nếu có status
  const displayRooms = displayRoomsRaw.filter(
    (r) => !r.status || r.status === "available"
  );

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
      "/images/RoomsSection1.jpg",
      "/images/RoomsSection2.jpg",
      "/images/RoomsSection3.jpg",
    ],
    []
  );

  const nameQuery = nameFilter.trim().toLowerCase();

  const filteredRooms = useMemo(() => {
    const filtered = displayRooms.filter((room) => {
      const matchesName =
        !nameQuery || (room.name || "").toLowerCase().includes(nameQuery);

      const matchesType =
        selectedTypes.length === 0 ||
        selectedTypes.includes((room.type || "").trim());

      const roomGuestCapacity = Number(room.max_adults || room.beds || 0);
      const matchesGuests =
        !guestFilter || roomGuestCapacity <= 0 || roomGuestCapacity >= Number(guestFilter);

      const featurePool = [
        room.description,
        ...(room.tags || []),
        ...(room.amenitiesLeft || []),
        ...(room.amenitiesRight || []),
        ...(room.amenities_list?.map((a) => a.name) || []),
      ]
        .filter(Boolean)
        .map((text) => String(text).toLowerCase());

      const matchesFeature =
        selectedFeatures.length === 0 ||
        selectedFeatures.every((feature) =>
          featurePool.some((text) => text.includes(feature.toLowerCase()))
        );

      return matchesName && matchesFeature && matchesType && matchesGuests;
    });
    return filtered.map((room, idx) => ({
      ...room,
      main_image: imagePool[idx % imagePool.length],
    }));
  }, [displayRooms, nameQuery, selectedFeatures, selectedTypes, imagePool]);

  const roomsToShow = filteredRooms;

  return (
    <section className="rooms-section" id="rooms">
      <h2 className="section-title">CÁC LOẠI PHÒNG</h2>
      <p className="section-subtitle">
        Chọn phòng phù hợp từ những thiết kế tinh tế, mang đến sự thoải mái và phong cách riêng.
      </p>

      {loading && <p style={{ textAlign: 'center', padding: '20px' }}>Đang tải phòng...</p>}
      {error && !loading && (
        <p style={{ textAlign: 'center', padding: '20px', color: '#666' }}>
          Đang dùng dữ liệu mẫu. {error.message || 'Không thể tải phòng.'}
        </p>
      )}

      {roomsToShow.length === 0 && !loading && (
        <p style={{ textAlign: 'center', padding: '20px', color: '#666' }}>
          Không có phòng phù hợp với tìm kiếm.
        </p>
      )}

      <div
        className="rooms-grid"
        style={{
          display: "grid",
          gridAutoFlow: "column",
          gridAutoColumns: "minmax(260px, 1fr)",
          gap: 16,
          overflowX: "auto",
          paddingBottom: 8,
          scrollSnapType: "x mandatory",
        }}
      >
        {roomsToShow.map((room) => (
          <div key={room.id} style={{ scrollSnapAlign: "start" }}>
            <RoomCard room={room} searchContext={searchContext} />
          </div>
        ))}
      </div>
    </section>
  );
};

export default RoomsSection;
