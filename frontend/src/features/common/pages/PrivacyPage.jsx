import React from "react";

const PrivacyPage = () => {
  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1 className="auth-card-title">Chính sách bảo mật</h1>

        <div style={{ fontSize: 14, color: "#444", lineHeight: 1.6 }}>
          <p>
            Hotel ROMANIA cam kết bảo vệ dữ liệu người dùng và đảm bảo quyền riêng tư
            trong toàn bộ dịch vụ đặt phòng và quản lý.
          </p>

          <h3 style={{ marginTop: 24, fontWeight: 600 }}>1. Thu thập dữ liệu</h3>
          <p>
            Chúng tôi thu thập thông tin cá nhân như tên, email, số điện thoại và
            thông tin đặt phòng để nâng cao chất lượng dịch vụ.
          </p>

          <h3 style={{ marginTop: 16, fontWeight: 600 }}>2. Sử dụng dữ liệu</h3>
          <p>Dữ liệu được sử dụng để xác nhận đặt phòng, hỗ trợ khách hàng và tối ưu hệ thống.</p>

          <h3 style={{ marginTop: 16, fontWeight: 600 }}>3. Bảo mật dữ liệu</h3>
          <p>
            Thông tin của bạn được lưu trữ an toàn và chỉ nhân sự được ủy quyền mới được truy cập.
          </p>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPage;
