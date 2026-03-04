"use client";
import React, { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "../../../lib/hooks/useAuth";

const LoginForm = ({ showSignupLink = false }) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const formData = new FormData(e.target);
    const email = formData.get("email");
    const password = formData.get("password");

    const result = await login({ email, password });

    if (result.success) {
      const redirectPath = searchParams.get("redirect");
      const isSafeRedirect =
        typeof redirectPath === "string" &&
        redirectPath.startsWith("/") &&
        !redirectPath.startsWith("//");
      if (isSafeRedirect) {
        router.push(redirectPath);
        return;
      }
      const role = (result.data?.user?.role || "customer").toLowerCase();
      if (role === "admin") {
        router.push("/admin");
      } else if (role === "staff") {
        router.push("/staff");
      } else {
        router.push("/home");
      }
    } else {
      setError(result.error?.message || result.error?.detail || "Đăng nhập thất bại. Vui lòng thử lại.");
    }
    setLoading(false);
  };

  return (
    <form className="auth-form" onSubmit={handleSubmit}>
      <div className="auth-field">
        <label className="auth-label">Email</label>
        <input type="email" name="email" className="auth-input" required />
      </div>

      <div className="auth-field">
        <label className="auth-label">Mật khẩu</label>
        <input type="password" name="password" className="auth-input" required />
      </div>

      {error && <p className="auth-error" style={{ color: 'red', marginBottom: '10px' }}>{error}</p>}
      
      <div className="auth-button-row">
        <button type="submit" className="auth-submit-btn" disabled={loading}>
          {loading ? "Đang đăng nhập..." : "Đăng nhập"}
        </button>
      </div>
      {showSignupLink && (
        <div className="auth-switch-row">
          <Link href="/signup" className="auth-switch-btn">
            Tạo tài khoản
          </Link>
        </div>
      )}
      <p className="social-terms">
        Khi đăng nhập hoặc tạo tài khoản, bạn đồng ý với{" "}
        <Link href="/terms">Điều khoản &amp; điều kiện</Link> và{" "}
        <Link href="/privacy">Chính sách bảo mật</Link>. <br />
        Đọc <Link href="/statement">Tuyên bố bảo mật</Link> để biết thêm chi tiết.
      </p>
    </form>
  );
};

export default LoginForm;
