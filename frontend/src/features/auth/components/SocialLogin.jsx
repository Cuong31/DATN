"use client";
import React from "react";
import Link from "next/link";

const SocialLogin = () => {
  return (
    <div className="social-login">
      <p className="social-login-text">Hoặc tiếp tục với</p>

      <div className="social-login-icons">
        <button type="button" className="social-icon social-icon--facebook">
          f
        </button>
        <button type="button" className="social-icon social-icon--google">
          G
        </button>
        <button type="button" className="social-icon social-icon--apple">
          
        </button>
      </div>

      {/* TEXT + LINKS */}
      <p className="social-terms">
        Khi đăng nhập hoặc tạo tài khoản, bạn đồng ý với{" "}
        <Link href="/terms">Điều khoản &amp; điều kiện</Link> và{" "}
        <Link href="/privacy">Chính sách bảo mật</Link>. <br />
        Đọc <Link href="/statement">Tuyên bố bảo mật</Link> để biết thêm chi tiết.
      </p>
    </div>
  );
};

export default SocialLogin;
