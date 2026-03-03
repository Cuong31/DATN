"use client";
import React, { useMemo } from "react";
import Link from "next/link";
import { useAuth } from "../../../lib/hooks/useAuth";
import { useRouter } from "next/navigation";
import { usePathname } from "next/navigation";

export default function Navbar() {
  const { authenticated, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  const breadcrumbs = useMemo(() => {
    const segments = (pathname || "").split("/").filter(Boolean);
    const labelMap = {
      home: "Trang chủ",
      booking: "Đặt phòng",
      cart: "Giỏ hàng",
      login: "Đăng nhập",
      signup: "Đăng ký",
      search: "Tìm kiếm",
      hotel: "Khách sạn",
      admin: "Quản trị",
      staff: "Nhân viên",
      review: "Xác nhận",
      "stay-details": "Chi tiết lưu trú",
      terms: "Điều khoản",
      privacy: "Chính sách bảo mật",
      statement: "Tuyên bố bảo mật",
      "403": "Không có quyền",
    };
    const items = [{ label: "Trang chủ", href: "/home" }];
    let current = "";
    segments.forEach((seg) => {
      current += `/${seg}`;
      const label =
        labelMap[seg] ||
        seg.replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
      items.push({ label, href: current });
    });
    return items;
  }, [pathname]);

  return (
    <header className="navbar">
      <div className="navbar-left">
        <span className="logo-text">Hotel ROMANIA</span>
        <nav style={{ display: "flex", gap: 6, marginLeft: 16, fontSize: 13 }}>
          {breadcrumbs.map((item, idx) => (
            <span key={`${item.href}-${idx}`} style={{ display: "flex", gap: 6 }}>
              <Link href={item.href}>{item.label}</Link>
              {idx < breadcrumbs.length - 1 && <span style={{ color: "#9ca3af" }}>›</span>}
            </span>
          ))}
        </nav>
      </div>

      <nav className="navbar-right">
        {/* Luôn đưa về /home + hash, nên từ /search, /hotel,... cũng quay về Home */}
        <Link href="/home">Trang chủ</Link>
        <Link href="/home#rooms">Phòng</Link>
        <Link href="/home#amenities">Tiện ích</Link>
        <Link href="/home#contact">Liên hệ</Link>
        <Link href="/cart">Giỏ hàng</Link>

        <Link href="/search" className="nav-book-btn">
          Đặt phòng
        </Link>
        {authenticated ? (
          <button
            type="button"
            onClick={handleLogout}
            className="nav-book-btn"
            style={{ background: "#ef4444", borderColor: "#ef4444" }}
          >
            Đăng xuất
          </button>
        ) : (
          <Link
            href="/login"
            className="nav-book-btn"
            style={{ background: "#2563eb", borderColor: "#2563eb" }}
          >
            Đăng nhập
          </Link>
        )}
      </nav>
    </header>
  );
}
