// src/features/home/components/AmenitiesSection.jsx
import React from "react";
import { HotelIcons } from "../../../assets/icons/HotelIcons";

/**
 * Danh sách tiện ích hiển thị trên Home
 * code phải khớp với cột `code` trong bảng `amenities`
 */
const AMENITIES = [
  // Room amenities
  { code: "wifi",              label: "Wi-Fi miễn phí" },
  { code: "air_conditioning",  label: "Điều hòa" },
  { code: "tv",                label: "TV màn hình phẳng" },
  { code: "mini_bar",          label: "Minibar" },
  { code: "work_desk",         label: "Bàn làm việc" },
  { code: "hair_dryer",        label: "Máy sấy tóc" },
  { code: "wardrobe",          label: "Tủ quần áo" },
  { code: "kettle",            label: "Ấm siêu tốc" },
  { code: "private_bathroom",  label: "Phòng tắm riêng" },
  { code: "room_service",      label: "Dịch vụ phòng" },

  // Hotel-level
  { code: "front_desk",        label: "Lễ tân 24/7" },
  { code: "restaurant",        label: "Nhà hàng" },
  { code: "bar_lounge",        label: "Quầy bar / Lounge" },
  { code: "swimming_pool",     label: "Hồ bơi" },
  { code: "spa",               label: "Spa & massage" },
  { code: "free_parking",      label: "Bãi đỗ xe miễn phí" },
  { code: "elevator",          label: "Thang máy" },
  { code: "security_cctv",     label: "An ninh giám sát cao" },

  // Special services
  { code: "private_cinema",    label: "Phòng chiếu phim riêng" },
  { code: "gym",               label: "Phòng gym / thể hình" },
  { code: "business_meeting",  label: "Phòng họp & kinh doanh" },
  { code: "currency_exchange", label: "Dịch vụ đổi tiền" },
  { code: "babysitting",       label: "Dịch vụ trông trẻ" },
];

const AmenitiesSection = () => {
  return (
    <section className="amenities-section">
      <div className="amenities-container">
        <h2 className="amenities-title">Tiện ích & dịch vụ tại Hotel ROMANIA</h2>
        <p className="amenities-subtitle">
          Trải nghiệm đầy đủ tiện ích trong phòng và dịch vụ khách sạn, từ Wi-Fi miễn phí,
          dịch vụ phòng đến phòng chiếu phim riêng, phòng gym, trung tâm hội họp, đổi tiền và trông trẻ.
        </p>

        <div className="amenities-grid">
          {AMENITIES.map((item) => {
            const IconComponent = HotelIcons[item.code];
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
