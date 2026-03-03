import React from "react";

const AmenityCard = ({ icon, title, description }) => {
  return (
    <div className="amenity-card">
      <div className="amenity-icon">{icon}</div>
      <h4>{title}</h4>
      <p>{description}</p>
    </div>
  );
};

export default AmenityCard;
