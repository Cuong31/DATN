"use client";
import React from "react";
import { useRouter } from "next/navigation";

const HeroSection = () => {
  const router = useRouter();

  const handleBookStay = () => {
    // đi thẳng tới form đặt phòng trống
    router.push("/search");
  };

  const handleExploreRooms = () => {
    // tới trang search để xem danh sách phòng/khách sạn
    router.push("/search");
  };

  return (
    <section
      className="hero"
      style={{
        backgroundImage:
          "url('/images/herosection.jpg')",
      }}
    >
      <div className="hero-overlay">
        <div className="hero-content">
          <p className="hero-subtitle">Đặt phòng dễ dàng – Trải nghiệm trọn vẹn</p>
          <h1 className="hero-title">Khám phá kỳ nghỉ hoàn hảo tại Hotel ROMANIA</h1>
          <div className="hero-actions">
            <button className="primary-btn" onClick={handleBookStay}>
              Đặt phòng ngay
            </button>
            <button className="secondary-btn" onClick={handleExploreRooms}>
              Khám phá phòng
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
