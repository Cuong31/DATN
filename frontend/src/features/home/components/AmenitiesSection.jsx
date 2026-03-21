// src/features/home/components/AmenitiesSection.jsx
"use client";

import React, { useMemo } from "react";
import { getHotelIconByCode } from "../../../assets/icons/HotelIcons";
import { useAmenities } from "../../../lib/hooks/useAmenities";
import { translateAmenityLabel } from "../../../lib/utils/amenityI18n";

const FALLBACK_AMENITY_CODES = [
  "free-wi-fi",
  "air-conditioning",
  "flat-screen-tv",
  "mini-bar",
  "work-desk",
  "hair-dryer",
  "wardrobe",
  "electric-kettle",
  "private-bathroom",
  "room-service",
  "24-7-front-desk",
  "restaurant",
  "bar-lounge",
  "swimming-pool",
  "spa-massage",
  "free-parking",
  "elevator",
  "high-security-surveillance",
  "private-cinema-room",
  "gym-fitness-center",
  "business-meeting-rooms",
  "currency-exchange-service",
  "babysitting-service",
];

const AmenitiesSection = () => {
  const { amenities: dbAmenities, loading, error } = useAmenities();

  const amenities = useMemo(() => {
    if (Array.isArray(dbAmenities) && dbAmenities.length > 0) {
      return dbAmenities
        .filter((item) => item?.code && item?.name)
        .map((item) => ({
          code: item.code,
          label: translateAmenityLabel(item.name),
        }));
    }
    return FALLBACK_AMENITY_CODES.map((code) => ({
      code,
      label: translateAmenityLabel(code.replaceAll("-", " ")),
    }));
  }, [dbAmenities]);

  return (
    <section className="amenities-section">
      <div className="amenities-container">
        <h2 className="amenities-title">Tiện ích & dịch vụ tại Hotel ROMANIA</h2>
        <p className="amenities-subtitle">
          Trải nghiệm đầy đủ tiện ích trong phòng và dịch vụ khách sạn, từ Wi-Fi miễn phí,
          dịch vụ phòng đến phòng chiếu phim riêng, phòng gym, trung tâm hội họp, đổi tiền và trông trẻ.
        </p>

        {loading ? (
          <p className="amenities-subtitle" style={{ marginTop: 8 }}>
            Đang tải danh sách tiện ích từ hệ thống...
          </p>
        ) : null}
        {error && (!dbAmenities || dbAmenities.length === 0) ? (
          <p className="amenities-subtitle" style={{ marginTop: 8 }}>
            Không tải được dữ liệu trực tiếp, đang dùng danh sách dự phòng.
          </p>
        ) : null}

        <div className="amenities-grid">
          {amenities.map((item) => {
            const IconComponent = getHotelIconByCode(item.code);
            return (
              <div key={item.code} className="amenity-card">
                <div className="amenity-icon-svg">
                  {IconComponent && <IconComponent />}
                </div>
                <p className="amenity-label">{item.label}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default AmenitiesSection;
