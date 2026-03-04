// src/features/hotel/components/HotelInfoPanel.jsx
import React from "react";
import { translateAmenityLabel } from "../../../lib/utils/amenityI18n";

const HotelInfoPanel = ({ hotel }) => {
  return (
    <section className="hotel-info-panel">
      <div className="hotel-info-header">
        <h1>{hotel.name}</h1>
        <p className="hotel-info-location">{hotel.location}</p>
      </div>

      <div className="hotel-info-tags">
        {hotel.tags.map((tag) => (
          <span key={tag}>{tag}</span>
        ))}
      </div>

      <p className="hotel-info-description">{hotel.detail}</p>

      <div className="hotel-info-extra">
        <div>
          <h4>Tiện ích nổi bật</h4>
          <ul>
            {hotel.amenities.map((a) => (
              <li key={a}>{translateAmenityLabel(a)}</li>
            ))}
          </ul>
        </div>
        <div>
          <h4>Nhận phòng / Trả phòng</h4>
          <p>Nhận phòng: 14:00</p>
          <p>Trả phòng: 12:00</p>
        </div>
      </div>
    </section>
  );
};

export default HotelInfoPanel;
