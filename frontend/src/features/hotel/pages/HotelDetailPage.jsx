"use client";
import React, { useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import Navbar from "../../../shared/components/layout/Navbar";
import Footer from "../../../shared/components/layout/Footer";
import { useRoom } from "../../../lib/hooks/useRooms";
import { getRoomById, rooms } from "../../../data/roomsData";
import { formatRoomPrice } from "../../../lib/utils/pricing";
import { useAuth } from "../../../lib/hooks/useAuth";
import { isAuthenticated } from "../../../lib/api/auth";
import { translateAmenityLabel } from "../../../lib/utils/amenityI18n";

const HotelDetailPage = () => {
  const params = useParams();
  const router = useRouter();
  const id = params?.id;
  const { room: apiRoom, loading, error } = useRoom(id);
  const { authenticated } = useAuth();

  // Fallback to static data if API fails
  const fallbackRoom = getRoomById(id) || rooms[0];
  const room = apiRoom || fallbackRoom;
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
  const fallbackImage = useMemo(() => {
    const key = Number(room.room_type_id || room.id || 0);
    const index = Number.isFinite(key) ? key % imagePool.length : 0;
    return imagePool[index] || "/images/RoomsSection1.jpg";
  }, [room, imagePool]);

  const handleBookNow = () => {
    // Use room_type_id from API or id from fallback
    const roomId = room.room_type_id || room.id;
    const bookingUrl = `/booking?roomId=${roomId}`;
    const loggedIn = authenticated || isAuthenticated();
    if (!loggedIn) {
      router.push(`/login?redirect=${encodeURIComponent(bookingUrl)}`);
      return;
    }
    router.push(bookingUrl);
  };

  if (loading) {
    return (
      <div className="hotel-detail-page">
        <Navbar />
        <main style={{ maxWidth: "1100px", margin: "0 auto", padding: "40px", textAlign: "center" }}>
          <p>Đang tải thông tin phòng...</p>
        </main>
        <Footer />
      </div>
    );
  }

  if (error && !room) {
    return (
      <div className="hotel-detail-page">
        <Navbar />
        <main style={{ maxWidth: "1100px", margin: "0 auto", padding: "40px", textAlign: "center" }}>
          <p style={{ color: "red" }}>Lỗi tải phòng: {error.message || "Không tìm thấy phòng"}</p>
          <button onClick={() => router.push("/search")} style={{ marginTop: "20px", padding: "10px 20px" }}>
            Quay lại tìm kiếm
          </button>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="hotel-detail-page">
      <Navbar />

      <main
        className="hotel-detail-main"
        style={{ maxWidth: "1100px", margin: "0 auto" }}
      >
        {/* ẢNH CHÍNH – 1 ảnh duy nhất theo từng loại phòng */}
        <img
          src={room.main_image || room.image || fallbackImage}
          alt={room.name}
          style={{
            width: "100%",
            height: "380px",
            objectFit: "cover",
            borderRadius: "12px",
            margin: "20px 0",
          }}
          onError={(e) => {
            e.currentTarget.src = "/images/RoomsSection1.jpg";
          }}
        />

        {/* TIÊU ĐỀ & THÔNG TIN CƠ BẢN */}
        <h2
          style={{
            fontSize: "26px",
            fontWeight: "600",
            marginTop: "10px",
          }}
        >
          {room.name}
        </h2>

        <div style={{ fontSize: "15px", marginTop: "6px" }}>
          {room.area}
        </div>

        <div style={{ marginTop: "8px", fontSize: "15px", color: "#444" }}>
          {room.stars ? `${room.stars} sao` : room.ratingText || ""}
          {room.max_adults && ` · Tối đa ${room.max_adults} người lớn`}
        </div>

        {/* REVIEW / ĐÁNH GIÁ */}
        {room.reviews &&
          room.reviews.map((review, index) => (
            <div
              key={index}
              style={{
                background: "#fff",
                padding: "16px",
                border: "1px solid #ececec",
                borderRadius: "10px",
                marginTop: "18px",
              }}
            >
              <strong>{review.author}</strong>
              <p style={{ marginTop: "6px", lineHeight: "1.5" }}>
                {review.text}
              </p>
            </div>
          ))}

        {/* GIÁ & NÚT BOOK */}
        <div style={{ marginTop: "20px", fontSize: "15px" }}>
          {room.max_adults ? `Tối đa ${room.max_adults} người lớn` : `${room.nights || 1} đêm`}
          {room.max_children > 0 && `, ${room.max_children} trẻ em`}
        </div>

        <div style={{ marginTop: "4px", color: "#888" }}>Từ</div>

        <div
          style={{
            fontSize: "22px",
            fontWeight: "700",
            color: "#2563eb",
          }}
        >
          {formatRoomPrice(room.base_price || room.price, room.currency)}
        </div>

        <button
          onClick={handleBookNow}
          style={{
            marginTop: "10px",
            padding: "10px 16px",
            background: "#2563eb",
            border: "none",
            color: "#fff",
            borderRadius: "6px",
            cursor: "pointer",
            fontSize: "15px",
          }}
        >
          Đặt phòng
        </button>

        {/* TIỆN NGHI PHÒNG */}
        {(room.amenities_list && room.amenities_list.length > 0) || (room.amenitiesLeft || room.amenitiesRight) && (
          <>
            <h3
              style={{
                marginTop: "30px",
                fontSize: "20px",
                fontWeight: "600",
              }}
            >
              Tiện ích phòng
            </h3>

            <div
              style={{
                display: "flex",
                gap: "40px",
                marginTop: "16px",
              }}
            >
              {room.amenities_list ? (
                <ul>
                  {room.amenities_list.map((amenity, i) => (
                    <li key={i}>{translateAmenityLabel(amenity.name)}</li>
                  ))}
                </ul>
              ) : (
                <>
                  <ul>
                    {room.amenitiesLeft &&
                      room.amenitiesLeft.map((item, i) => (
                        <li key={i}>{translateAmenityLabel(item)}</li>
                      ))}
                  </ul>
                  <ul>
                    {room.amenitiesRight &&
                      room.amenitiesRight.map((item, i) => (
                        <li key={i}>{translateAmenityLabel(item)}</li>
                      ))}
                  </ul>
                </>
              )}
            </div>
          </>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default HotelDetailPage;
