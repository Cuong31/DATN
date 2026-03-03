import React from "react";

const TermsPage = () => {
  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1 className="auth-card-title">Điều khoản &amp; điều kiện</h1>

        <div style={{ fontSize: 14, color: "#444", lineHeight: 1.6 }}>
          <p>
            Điều khoản &amp; điều kiện này quy định việc sử dụng nền tảng đặt phòng
            Hotel ROMANIA và các dịch vụ liên quan.
          </p>

          <h3 style={{ marginTop: 24, fontWeight: 600 }}>1. Chính sách đặt phòng</h3>
          <p>
            Người dùng phải cung cấp thông tin chính xác khi đặt phòng. Thông tin
            sai lệch có thể dẫn đến hủy đặt phòng.
          </p>

          <h3 style={{ marginTop: 16, fontWeight: 600 }}>2. Thanh toán</h3>
          <p>
            Thanh toán phải được thực hiện theo yêu cầu. Giá phòng và phí dịch vụ
            có thể thay đổi tùy theo chính sách khách sạn.
          </p>

          <h3 style={{ marginTop: 16, fontWeight: 600 }}>3. Hủy đặt phòng</h3>
          <p>
            Điều kiện hủy phụ thuộc vào loại phòng và gói đặt. Các đặt phòng không
            hoàn tiền sẽ không thể hủy.
          </p>

          <h3 style={{ marginTop: 16, fontWeight: 600 }}>4. Trách nhiệm</h3>
          <p>
            Người dùng có trách nhiệm bảo mật tài khoản và thông tin đặt phòng.
          </p>
        </div>
      </div>
    </div>
  );
};

export default TermsPage;
