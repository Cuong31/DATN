import React from "react";

const GallerySection = () => {
  return (
    <section className="gallery-section">
      <div className="gallery-inner">
        <div className="gallery-grid">
          {/* Ảnh bên trái */}
          <div className="gallery-item">
            <img
              src="/images/gallerysection1.jpg"
              alt="Phòng ngủ ấm cúng"
            />
          </div>

          {/* Ảnh bên phải */}
          <div className="gallery-item">
            <img
              src="/images/gallerysection2.jpg"
              alt="Bàn làm việc trong phòng"
            />
          </div>
        </div>
      </div>
    </section>
  );
};

export default GallerySection;
