// src/features/hotel/components/HotelGallery.jsx
import React from "react";

const HotelGallery = ({ hotel }) => {
  return (
    <section className="hotel-gallery">
      <div className="hotel-gallery-main">
        <img src={hotel.image} alt={hotel.name} />
      </div>
      <div className="hotel-gallery-side">
        {hotel.gallery.map((img, i) => (
          <img key={i} src={img} alt={`${hotel.name} ${i + 1}`} />
        ))}
      </div>
    </section>
  );
};

export default HotelGallery;
