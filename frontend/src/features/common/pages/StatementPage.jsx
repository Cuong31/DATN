import React from "react";

const StatementPage = () => {
  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1 className="auth-card-title">Tuyên bố bảo mật</h1>

        <div style={{ fontSize: 14, color: "#444", lineHeight: 1.6 }}>
          <p>
            Tuyên bố bảo mật này mô tả cách Hotel ROMANIA xử lý thông tin cá nhân
            được thu thập từ người dùng nền tảng.
          </p>

          <h3 style={{ marginTop: 24, fontWeight: 600 }}>1. Minh bạch</h3>
          <p>
            Người dùng sẽ được thông báo về dữ liệu được thu thập và cách dữ liệu được sử dụng.
          </p>

          <h3 style={{ marginTop: 16, fontWeight: 600 }}>2. Quyền kiểm soát của người dùng</h3>
          <p>
            Bạn có thể yêu cầu chỉnh sửa hoặc xóa dữ liệu bằng cách liên hệ bộ phận hỗ trợ.
          </p>

          <h3 style={{ marginTop: 16, fontWeight: 600 }}>3. Tuân thủ</h3>
          <p>
            Chúng tôi tuân thủ các tiêu chuẩn bảo mật theo quy định pháp luật và tổ chức.
          </p>
        </div>
      </div>
    </div>
  );
};

export default StatementPage;
