"use client";
import React, { useMemo, useState } from "react";
import Navbar from "../../../shared/components/layout/Navbar";
import Footer from "../../../shared/components/layout/Footer";
import HeroSection from "../components/HeroSection";
import RoomsSection from "../components/RoomsSection";
import AmenitiesSection from "../components/AmenitiesSection";
import GallerySection from "../components/GallerySection";
import { useAmenities } from "../../../lib/hooks/useAmenities";

const HomePage = () => {
  const [nameFilter, setNameFilter] = useState("");
  const [selectedFeatures, setSelectedFeatures] = useState([]);
  const [selectedTypes, setSelectedTypes] = useState([]);
  const [showAllAmenities, setShowAllAmenities] = useState(true);
  const { amenities: dbAmenities, loading: loadingAmenities, error: amenitiesError } = useAmenities();

  const fallbackAmenities = useMemo(
    () => [
      "Wi-Fi",
      "Air conditioning",
      "Work desk",
      "City view",
      "Smart TV",
      "Mini bar",
      "Room service",
      "Breakfast",
      "Gym",
      "Pool",
    ],
    []
  );

  // Dùng toàn bộ amenities từ section Amenities & Services (AMENITIES) nếu API fail
  const mergedAmenities = useMemo(() => {
    const apiNames = (dbAmenities || []).map((a) => a.name).filter(Boolean);
    return apiNames.length > 0 ? apiNames : fallbackAmenities;
  }, [dbAmenities, fallbackAmenities]);

  const fullFeatureOptions = useMemo(() => mergedAmenities, [mergedAmenities]);

  const featureOptions = useMemo(() => {
    if (showAllAmenities) return fullFeatureOptions;
    // short list = top 8 amenities from DB
    return fullFeatureOptions.slice(0, 8);
  }, [showAllAmenities, fullFeatureOptions]);

  const typeOptions = useMemo(
    () => [
      { value: "Room", label: "Phòng" },
      { value: "Suite", label: "Suite" },
    ],
    []
  );

  const translateAmenityLabel = (name) => {
    const map = {
      "Wi-Fi": "Wi-Fi",
      "Free Wi-Fi": "Wi-Fi miễn phí",
      "Air conditioning": "Điều hòa",
      "Work desk": "Bàn làm việc",
      "City view": "Hướng thành phố",
      "Smart TV": "TV thông minh",
      "Mini bar": "Minibar",
      "Room service": "Dịch vụ phòng",
      Breakfast: "Bữa sáng",
      Gym: "Phòng gym",
      Pool: "Hồ bơi",
      "Flat-screen TV": "TV màn hình phẳng",
      "Hair dryer": "Máy sấy tóc",
      Wardrobe: "Tủ quần áo",
      "Electric kettle": "Ấm siêu tốc",
      "Private bathroom": "Phòng tắm riêng",
      "24/7 Front desk": "Lễ tân 24/7",
      Restaurant: "Nhà hàng",
      "Bar / Lounge": "Quầy bar / Lounge",
      "Swimming pool": "Hồ bơi",
      "Spa & Massage": "Spa & massage",
      "Free parking": "Bãi đỗ xe miễn phí",
      Elevator: "Thang máy",
      "High security surveillance": "An ninh giám sát cao",
      "Private cinema room": "Phòng chiếu phim riêng",
      "Gym / Fitness center": "Phòng gym / thể hình",
      "Business & meeting rooms": "Phòng họp & kinh doanh",
      "Currency exchange service": "Dịch vụ đổi tiền",
      "Babysitting service": "Dịch vụ trông trẻ",
    };
    return map[name] || name;
  };

  const toggleSelection = (value, list, setter) => {
    setter((prev) =>
      prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]
    );
  };

  const resetFilters = () => {
    setNameFilter("");
    setSelectedFeatures([]);
    setSelectedTypes([]);
    setShowAllAmenities(false);
  };

  return (
    <div className="home-page">
      <Navbar />
      
      <section className="rooms-filter" style={{ padding: "20px 16px" }}>
        <div
          style={{
            maxWidth: 960,
            margin: "0 auto",
            display: "flex",
            flexDirection: "column",
            gap: 16,
          }}
        >
          {/* Search bar */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              padding: "10px 14px",
              border: "1px solid #e5e5e5",
              borderRadius: 12,
              boxShadow: "0 6px 16px rgba(0,0,0,0.04)",
              background: "#fff",
            }}
          >
            <span
              aria-hidden
              style={{
                display: "inline-flex",
                width: 24,
                height: 24,
                alignItems: "center",
                justifyContent: "center",
                color: "#6b7280",
                fontSize: 16,
              }}
            >
              🔍
            </span>
            <input
              aria-label="Tìm theo tên phòng"
              type="text"
              placeholder="Tìm theo tên phòng (ví dụ: Deluxe, Suite...)"
              value={nameFilter}
              onChange={(e) => setNameFilter(e.target.value)}
              style={{
                flex: 1,
                border: "none",
                outline: "none",
                fontSize: 15,
                padding: "8px 4px",
                color: "#1f2937",
              }}
            />
          </div>

          {/* Type filter chips */}
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <label style={{ fontWeight: 600, color: "#1f2937" }}>
              Loại phòng
            </label>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {typeOptions.map((type) => {
                const active = selectedTypes.includes(type.value);
                return (
                  <button
                    key={type.value}
                    type="button"
                    onClick={() =>
                      toggleSelection(type.value, selectedTypes, setSelectedTypes)
                    }
                    style={{
                      padding: "8px 14px",
                      borderRadius: 999,
                      border: active ? "1px solid #2563eb" : "1px solid #e5e7eb",
                      background: active ? "#2563eb" : "#fff",
                      color: active ? "#fff" : "#1f2937",
                      cursor: "pointer",
                      boxShadow: active
                        ? "0 6px 16px rgba(37, 99, 235, 0.25)"
                        : "none",
                      transition: "all 0.15s ease",
                    }}
                  >
                    {type.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Feature filter chips */}
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <label style={{ fontWeight: 600, color: "#1f2937", margin: 0 }}>
                Đặc điểm / tiện ích
              </label>
              <button
                type="button"
                onClick={resetFilters}
                style={{
                  padding: "6px 10px",
                  borderRadius: 8,
                  border: "1px solid #e5e7eb",
                  background: "#fff",
                  cursor: "pointer",
                  fontSize: 13,
                }}
              >
                Đặt lại lọc
              </button>
              <button
                type="button"
                onClick={() => setShowAllAmenities((p) => !p)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "6px 10px",
                  borderRadius: 8,
                  border: "1px solid #e5e7eb",
                  background: "#fff",
                  cursor: "pointer",
                  fontSize: 13,
                }}
                aria-label="Hiển thị danh sách tiện ích"
              >
                <span>{showAllAmenities ? "Ẩn bớt" : "Hiển thị tất cả"}</span>
                <span style={{ fontSize: 16 }}>{showAllAmenities ? "▲" : "▼"}</span>
                <span style={{ color: "#6b7280" }}>({fullFeatureOptions.length})</span>
              </button>
            </div>
            {loadingAmenities && (
              <div style={{ color: "#6b7280", fontSize: 13 }}>Đang tải tiện ích...</div>
            )}
            {amenitiesError && fullFeatureOptions.length === 0 && !loadingAmenities && (
              <div style={{ color: "red", fontSize: 13 }}>
                Không tải được tiện ích. Đang dùng danh sách mặc định.
              </div>
            )}
            <div
              style={{
                display: "flex",
                gap: 8,
                flexWrap: "nowrap",
                overflowX: "auto",
                paddingBottom: 4,
                scrollbarWidth: "thin",
              }}
            >
              {featureOptions.map((feature) => {
                const active = selectedFeatures.includes(feature);
                return (
                  <button
                    key={feature}
                    type="button"
                    onClick={() =>
                      toggleSelection(
                        feature,
                        selectedFeatures,
                        setSelectedFeatures
                      )
                    }
                    style={{
                      padding: "8px 14px",
                      borderRadius: 999,
                      border: active ? "1px solid #16a34a" : "1px solid #e5e7eb",
                      background: active ? "#16a34a" : "#fff",
                      color: active ? "#fff" : "#1f2937",
                      cursor: "pointer",
                      boxShadow: active
                        ? "0 6px 16px rgba(22, 163, 74, 0.25)"
                        : "none",
                      transition: "all 0.15s ease",
                    }}
                  >
                    {translateAmenityLabel(feature)}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <RoomsSection
        nameFilter={nameFilter}
        selectedFeatures={selectedFeatures}
        selectedTypes={selectedTypes}
      />
      <HeroSection />
      <AmenitiesSection />
      <GallerySection />
      <Footer />
    </div>
  );
};

export default HomePage;