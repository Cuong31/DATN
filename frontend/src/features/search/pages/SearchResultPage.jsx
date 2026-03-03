"use client";
import React, { useMemo } from "react";
import Navbar from "../../../shared/components/layout/Navbar";
import Footer from "../../../shared/components/layout/Footer";
import HotelResultCard from "../components/HotelResultCard";
import { useRooms } from "../../../lib/hooks/useRooms";
import { rooms as fallbackRooms } from "../../../data/roomsData";

const SearchResultPage = () => {
  const { rooms, loading, error } = useRooms();
  const displayRooms = rooms.length > 0 ? rooms : fallbackRooms;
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
      "/images/GallerySection1.jpg",
      "/images/GallerySection2.jpg",
      "/images/herosection.jpg",
    ],
    []
  );
  const roomsWithImages = useMemo(() => {
    return displayRooms.map((room, idx) => ({
      ...room,
      main_image: imagePool[idx % imagePool.length],
    }));
  }, [displayRooms, imagePool]);

  return (
    <div className="search-page">
      <Navbar />

      <main className="search-main">
        {/* Result header */}
        <section className="search-result-header">
          <h2>VLU ROMANIA</h2>
          <p>
            {loading ? "Đang tải..." : `${displayRooms.length} phòng được tìm thấy`}
          </p>
        </section>

        {loading && (
          <div style={{ textAlign: 'center', padding: '40px' }}>
            Đang tải phòng...
          </div>
        )}

        {error && !loading && (
          <div style={{ textAlign: 'center', padding: '20px', color: '#666' }}>
            Đang dùng dữ liệu mẫu. {error.message || 'Không thể tải phòng.'}
          </div>
        )}

        {/* Room list */}
        {!loading && (
          <section className="search-result-list">
            {roomsWithImages.map((room) => (
              <HotelResultCard key={room.id} hotel={room} />
            ))}
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default SearchResultPage;
