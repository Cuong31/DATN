import React from "react";

const Footer = () => {
  return (
    <footer className="footer" id="contact">
      <div className="contact-layout">
        {/* Cột 1: giới thiệu ngắn */}
        <div className="contact-col contact-about">
          <h3 className="contact-logo">Hotel ROMANIA</h3>
          <p className="contact-text">
            Hotel ROMANIA mang đến trải nghiệm lưu trú hiện đại, thoải mái cho sinh viên,
            giảng viên và du khách. Đặt phòng nhanh chóng, quản lý đặt chỗ đơn giản và hỗ trợ 24/7.
          </p>
        </div>

        {/* Cột 4: Liên hệ với chúng tôi */}
        <div className="contact-col contact-main">
          <h4 className="contact-heading">LIÊN HỆ</h4>
            <div className="contact-info">
            <span>Điện thoại: 123-123</span><p>
            <span>Email: cuong@gmail.com</span>
            </p>
          </div>
          <div className="contact-info">
            <a
              href="https://www.youtube.com/@Cunhihihihihi"
              target="_blank"
              rel="noopener noreferrer"
              className="contact-social-circle"
              aria-label="YouTube"
            >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="22"
              height="22"
              viewBox="0 0 24 24"
            >
            <path
              d="M23.498 6.186a2.974 2.974 0 0 0-2.09-2.103C19.691 
              3.5 12 3.5 12 3.5s-7.691 0-9.408.583a2.974 2.974 0 
              0 0-2.09 2.103A31.533 31.533 0 0 0 .5 12a31.533 
              31.533 0 0 0 .002 5.814 2.974 2.974 0 0 0 
              2.09 2.103C4.309 20.5 12 20.5 12 20.5s7.691 0 9.408-.583a2.974 
              2.974 0 0 0 2.09-2.103A31.533 31.533 0 0 0 
              23.5 12a31.533 31.533 0 0 0-.002-5.814zM9.75 
              15.568V8.432L15.818 12 9.75 15.568z"
            fill="#111827"
            />
            </svg>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;