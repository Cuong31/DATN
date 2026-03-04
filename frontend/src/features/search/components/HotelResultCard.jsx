"use client";
import React from "react";
import { formatRoomPrice } from "../../../lib/utils/pricing";
import { useRouter } from "next/navigation";
import { translateAmenityLabel } from "../../../lib/utils/amenityI18n";

const HotelResultCard = ({ hotel }) => {
  const router = useRouter();
  const typeLabel =
    hotel.type === "Room" ? "Phòng" : hotel.type === "Suite" ? "Suite" : hotel.type;

  const handleViewRooms = () => {
    const roomId = hotel.room_type_id || hotel.id;
    router.push(`/hotel/${roomId}/rooms`);
  };

  return (
    <article className="search-card">
      {/* Cột trái: ảnh */}
      <div className="search-card-image-wrap">
        <img
          src={hotel.main_image || hotel.image}
          alt={hotel.name}
          onError={(e) => {
            e.currentTarget.src = "/images/RoomsSection1.jpg";
          }}
        />
      </div>

      {/* Cột giữa: thông tin phòng */}
      <div>
        <h3 className="search-card-name">{hotel.name}</h3>
        <p className="search-card-area">{hotel.area}</p>

        <div className="search-card-type">
          {typeLabel}{" "}
          {hotel.stars ? (
            <span className="search-card-stars">
              {"★".repeat(hotel.stars)}
            </span>
          ) : null}
        </div>

        <div className="search-card-tags">
          {hotel.amenities_list?.slice(0, 3).map((amenity, index) => (
            <span key={index}>{translateAmenityLabel(amenity.name)}</span>
          )) || hotel.tags?.map((tag, index) => (
            <span key={index}>{tag}</span>
          ))}
        </div>
      </div>

      {/* Cột phải: giá + nút */}
      <div className="search-card-book">
        <div className="search-card-price-line">
          <span>Từ </span>
          <span className="price">
            {formatRoomPrice(hotel.base_price || hotel.price, hotel.currency)}
          </span>
        </div>

        <button className="search-card-btn" onClick={handleViewRooms}>
          Xem phòng
        </button>
      </div>
    </article>
  );
};

export default HotelResultCard;
