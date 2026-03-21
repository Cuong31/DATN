"use client";
import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "../../../lib/hooks/useAuth";
import SocialLogin from "./SocialLogin";

const SignupForm = () => {
  const router = useRouter();
  const { register } = useAuth();
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const formData = new FormData(e.target);
    const fullName = formData.get("fullName")?.trim();
    const email = formData.get("email")?.trim();
    const password = formData.get("password")?.trim();
    const confirmPassword = formData.get("confirmPassword")?.trim();

    if (!fullName) {
      setError("Vui lòng nhập họ và tên");
      setLoading(false);
      return;
    }

    // Validate passwords match
    if (password !== confirmPassword) {
      setError("Mật khẩu không khớp");
      setLoading(false);
      return;
    }

    const result = await register({
      full_name: fullName,
      email,
      password,
      password_confirm: confirmPassword,
    });

    if (result.success) {
      router.push("/login");
    } else {
      // Hiển thị lỗi chi tiết hơn
      console.error("Registration error:", result.error);
      let errorMessage = "Đăng ký thất bại. Vui lòng thử lại.";
      
      if (result.error) {
        // Xử lý Network Error - Backend chưa chạy
        if (result.error.message === 'Network Error' || result.error.message?.includes('ERR_CONNECTION_REFUSED')) {
          errorMessage = "Không thể kết nối máy chủ. Vui lòng đảm bảo backend Django đang chạy tại http://localhost:8000";
        }
        // Xử lý các loại lỗi khác nhau từ Django
        else if (typeof result.error === 'string') {
          errorMessage = result.error;
        } else if (result.error.message) {
          errorMessage = result.error.message;
        } else if (result.error.detail) {
          errorMessage = result.error.detail;
        } else if (result.error.full_name) {
          errorMessage = Array.isArray(result.error.full_name) ? result.error.full_name[0] : result.error.full_name;
        } else if (result.error.email) {
          errorMessage = Array.isArray(result.error.email) ? result.error.email[0] : result.error.email;
        } else if (result.error.password) {
          errorMessage = Array.isArray(result.error.password) ? result.error.password[0] : result.error.password;
        } else if (result.error.non_field_errors) {
          errorMessage = Array.isArray(result.error.non_field_errors) ? result.error.non_field_errors[0] : result.error.non_field_errors;
        } else {
          // Hiển thị tất cả lỗi nếu có
          const errors = Object.values(result.error).flat();
          if (errors.length > 0) {
            errorMessage = errors[0];
          }
        }
      }
      
      setError(errorMessage);
    }
    setLoading(false);
  };

  return (
    <form className="auth-form" onSubmit={handleSubmit}>
      <div className="auth-field">
        <label htmlFor="signup-full-name" className="auth-label">
          Họ và tên
        </label>
        <input
          id="signup-full-name"
          name="fullName"
          type="text"
          className="auth-input"
          placeholder="Nguyễn Văn A"
          required
        />
      </div>

      <div className="auth-field">
        <label htmlFor="signup-email" className="auth-label">
          Email
        </label>
        <input
          id="signup-email"
          name="email"
          type="email"
          className="auth-input"
          placeholder="you@example.com"
          required
        />
      </div>

      <div className="auth-field">
        <label htmlFor="signup-password" className="auth-label">
          Mật khẩu
        </label>
        <input
          id="signup-password"
          name="password"
          type="password"
          className="auth-input"
          placeholder="••••••••"
          required
        />
      </div>

      <div className="auth-field">
        <label htmlFor="signup-confirm" className="auth-label">
          Nhập lại mật khẩu
        </label>
        <input
          id="signup-confirm"
          name="confirmPassword"
          type="password"
          className="auth-input"
          placeholder="••••••••"
          required
        />
      </div>

      {error && <p className="auth-error" style={{ color: 'red', marginBottom: '10px' }}>{error}</p>}

      <div className="auth-button-row">
        <button type="submit" className="auth-submit-btn" disabled={loading}>
          {loading ? "Đang đăng ký..." : "Đăng ký"}
        </button>
      </div>

      <div className="auth-switch-row">
        <span style={{ color: "#6b7280", fontSize: 14 }}>Đã có tài khoản?</span>{" "}
        <Link href="/login" className="auth-switch-btn">
          Đăng nhập
        </Link>
      </div>

      <SocialLogin />
    </form>
  );
};

export default SignupForm;
