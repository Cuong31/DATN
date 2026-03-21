"use client";
import React, { useEffect, useMemo, useState } from "react";
import Navbar from "../../../shared/components/layout/Navbar";
import Footer from "../../../shared/components/layout/Footer";
import { deleteCartItem, listCartItems, updateCartItem } from "../../../lib/api/cart";
import { useAuth } from "../../../lib/hooks/useAuth";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { computeDisplayPrice, formatRoomPrice, formatVnd } from "../../../lib/utils/pricing";
import { translateAmenityLabel } from "../../../lib/utils/amenityI18n";

const getCartStatusMeta = (status) => {
  const normalized = String(status || "pending").toLowerCase();
  if (["confirmed", "checked_in", "completed"].includes(normalized)) {
    return {
      label: "Đã xác nhận",
      background: "#f0fdf4",
      border: "#86efac",
      badgeBackground: "#dcfce7",
      badgeColor: "#166534",
    };
  }
  return {
    label: "Đang chờ xác nhận",
    background: "#fef2f2",
    border: "#fca5a5",
    badgeBackground: "#fee2e2",
    badgeColor: "#b91c1c",
  };
};

const CartPage = () => {
  const { authenticated } = useAuth();
  const router = useRouter();
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [loadingId, setLoadingId] = useState(null);
  const [editDrafts, setEditDrafts] = useState({});
  const [editingId, setEditingId] = useState(null);

  const fetchCartItems = async () => {
    if (!authenticated) return;
    setLoading(true);
    const res = await listCartItems();
    if (res.success) {
      const data = Array.isArray(res.data) ? res.data : res.data?.results || [];
      setCartItems(data);
      setError(null);
    } else {
      setError(res.error);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchCartItems();
  }, [authenticated]);

  useEffect(() => {
    if (!authenticated) return undefined;

    const refreshCart = () => {
      fetchCartItems();
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        refreshCart();
      }
    };

    window.addEventListener("focus", refreshCart);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    const intervalId = window.setInterval(refreshCart, 15000);

    return () => {
      window.removeEventListener("focus", refreshCart);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.clearInterval(intervalId);
    };
  }, [authenticated]);

  const parseAmenities = (specialRequest) => {
    const raw = String(specialRequest || "");
    if (!raw) return [];
    const cleaned = raw
      .replace(/^Amenities requested:\s*/i, "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => s.replace(/\s*\(\d[\d.,]*\s*đ\)\s*$/i, "").trim());
    return cleaned.map((name) => translateAmenityLabel(name));
  };

  const getAmenitySurchargeVnd = (specialRequest) => {
    const raw = String(specialRequest || "");
    if (!raw) return 0;
    const matches = raw.match(/\(([\d.,\s]+)\s*(?:đ|vnd)\)/gi) || [];
    return matches.reduce((sum, token) => {
      const numeric = String(token).replace(/[^\d]/g, "");
      const value = Number(numeric || 0);
      return sum + (Number.isNaN(value) ? 0 : value);
    }, 0);
  };

  const visibleCartItems = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return cartItems
      .filter((item) => {
        const checkInDate = new Date(item.check_in_date);
        if (Number.isNaN(checkInDate.getTime())) {
          return false;
        }
        checkInDate.setHours(0, 0, 0, 0);
        return checkInDate >= today;
      })
      .sort((a, b) => {
        const createdA = new Date(a.created_at || 0).getTime();
        const createdB = new Date(b.created_at || 0).getTime();
        if (createdA !== createdB) {
          return createdB - createdA;
        }
        return Number(b.cart_item_id || 0) - Number(a.cart_item_id || 0);
      });
  }, [cartItems]);

  const handleDeleteCartItem = async (item) => {
    const cartItemId = item.cart_item_id;
    if (!cartItemId) return;
    const key = cartItemId;
    setLoadingId(key);
    const res = await deleteCartItem(cartItemId);
    if (res.success) {
      await fetchCartItems();
    } else {
      alert(res.error?.message || res.error?.detail || "Xóa khỏi giỏ thất bại");
    }
    setLoadingId(null);
  };

  const startEditing = (item) => {
    const key = item.cart_item_id;
    setEditingId(key);
    setEditDrafts((prev) => ({
      ...prev,
      [key]: {
        check_in_date: item.check_in_date || "",
        check_out_date: item.check_out_date || "",
        num_adults: Number(item.num_adults || 1),
      },
    }));
  };

  const cancelEditing = () => {
    setEditingId(null);
  };

  const saveCartItem = async (item) => {
    const key = item.cart_item_id;
    const draft = editDrafts[key];
    if (!draft) return;
    if (draft.check_in_date && draft.check_out_date) {
      const checkIn = new Date(draft.check_in_date);
      const checkOut = new Date(draft.check_out_date);
      if (Number.isNaN(checkIn.getTime()) || Number.isNaN(checkOut.getTime()) || checkOut <= checkIn) {
        alert("Ngày trả phòng cần sau ngày nhận phòng.");
        return;
      }
    }
    setLoadingId(key);
    const res = await updateCartItem(key, {
      check_in_date: draft.check_in_date,
      check_out_date: draft.check_out_date,
      num_adults: Number(draft.num_adults || 1),
    });
    if (res.success) {
      setEditingId(null);
      await fetchCartItems();
    } else {
      alert(res.error?.message || res.error?.detail || "Cập nhật giỏ thất bại");
    }
    setLoadingId(null);
  };

  const buildEditBookingUrl = (item) => {
    const params = new URLSearchParams({
      roomId: String(item.room_type?.room_type_id || item.room_type_id || ""),
      checkIn: item.check_in_date || "",
      checkOut: item.check_out_date || "",
      guests: String(item.num_adults || 1),
    });
    if (item.room?.room_id || item.room_id) {
      params.set("room", String(item.room?.room_id || item.room_id));
    }
    return `/booking?${params.toString()}`;
  };

  return (
    <div className="cart-page">
      <Navbar />
      <main style={{ maxWidth: 1100, margin: "0 auto", padding: "24px 16px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
          <h1 style={{ fontSize: 24, fontWeight: 700, margin: 0 }}>Giỏ đặt phòng</h1>
          <button
            onClick={fetchCartItems}
            style={{
              padding: "8px 12px",
              borderRadius: 8,
              border: "1px solid #e5e7eb",
              background: "#fff",
              cursor: "pointer",
            }}
          >
            Tải lại
          </button>
        </div>

        {error && (
          <p style={{ color: "red" }}>
            {error.message || error.detail || String(error)}
          </p>
        )}

        {loading && <p>Đang tải giỏ...</p>}

        {!loading && visibleCartItems.length === 0 && (
          <p style={{ marginTop: 16 }}>
            Chưa có mục nào trong giỏ đặt phòng.
            {" "}
            <Link href="/home" style={{ color: "#2563eb" }}>Về trang chủ</Link>
          </p>
        )}

        {!loading && visibleCartItems.length > 0 && (
          <div
            style={{
              display: "block",
              marginTop: 12,
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {visibleCartItems.map((item) => {
              const cartDisplayId = item.cart_item_id;
              const amenities = parseAmenities(item.special_request);
              const amenitySurchargeVnd = getAmenitySurchargeVnd(item.special_request);
              const statusMeta = getCartStatusMeta(item.booking_status);
              const displayCurrency =
                item.currency || item.room?.room_type?.currency || item.room_type?.currency || "USD";
              const roomTypeName =
                item.room_type?.name ||
                "Loại phòng —";
              const roomTypeId =
                item.room_type?.room_type_id ?? item.room_type_id ?? null;
              const roomImage =
                item.room_type?.image ||
                item.room?.image ||
                "/images/RoomsSection1.jpg";
              const draft = editDrafts[cartDisplayId] || {};
              const nights = (() => {
                const start = new Date(draft.check_in_date || item.check_in_date);
                const end = new Date(draft.check_out_date || item.check_out_date);
                const diff = (end - start) / (1000 * 60 * 60 * 24);
                return !Number.isNaN(diff) && diff > 0 ? diff : 1;
              })();
              const roomPricePerNight =
                item.room?.price_with_delta ??
                computeDisplayPrice(item.room) ??
                computeDisplayPrice(item.room_type);
              const totalPrice = Number(item.total_price ?? item.price_snapshot ?? 0);
              return (
              <div
                key={cartDisplayId}
                style={{
                  border: `1px solid ${statusMeta.border}`,
                  borderRadius: 10,
                  padding: 12,
                  display: "grid",
                  gridTemplateColumns: "140px 1fr auto",
                  gap: 12,
                  background: statusMeta.background,
                }}
              >
                <img
                  src={roomImage}
                  alt={roomTypeName}
                  style={{ width: "100%", height: 120, objectFit: "cover", borderRadius: 10 }}
                  onError={(e) => {
                    e.currentTarget.src = "/images/RoomsSection1.jpg";
                  }}
                />
                <div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      flexWrap: "wrap",
                      marginBottom: 2,
                    }}
                  >
                    <div style={{ color: "#2563eb", fontWeight: 700 }}>
                      ID giỏ hàng: #{cartDisplayId}
                    </div>
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        padding: "4px 8px",
                        borderRadius: 999,
                        fontSize: 12,
                        fontWeight: 700,
                        background: statusMeta.badgeBackground,
                        color: statusMeta.badgeColor,
                      }}
                    >
                      {statusMeta.label}
                    </span>
                  </div>
                  <div style={{ fontWeight: 700 }}>
                    Loại phòng: {roomTypeName ||
                      (roomTypeId ? `Loại phòng ${roomTypeId}` : "Loại phòng —")}{" "}
                    {item.room?.room_number
                      ? `(Phòng #${item.room.room_number})`
                      : item.room_id
                      ? `(Phòng #${item.room_id})`
                      : ""}
                  </div>
                  {editingId === cartDisplayId ? (
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 120px", gap: 8, marginTop: 8 }}>
                      <input
                        type="date"
                        value={draft.check_in_date || ""}
                        onChange={(e) =>
                          setEditDrafts((prev) => ({
                            ...prev,
                            [cartDisplayId]: { ...prev[cartDisplayId], check_in_date: e.target.value },
                          }))
                        }
                        style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #e5e7eb" }}
                      />
                      <input
                        type="date"
                        value={draft.check_out_date || ""}
                        onChange={(e) =>
                          setEditDrafts((prev) => ({
                            ...prev,
                            [cartDisplayId]: { ...prev[cartDisplayId], check_out_date: e.target.value },
                          }))
                        }
                        style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #e5e7eb" }}
                      />
                      <input
                        type="number"
                        min="1"
                        max="10"
                        value={draft.num_adults || 1}
                        onChange={(e) =>
                          setEditDrafts((prev) => ({
                            ...prev,
                            [cartDisplayId]: { ...prev[cartDisplayId], num_adults: Number(e.target.value || 1) },
                          }))
                        }
                        style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #e5e7eb" }}
                      />
                    </div>
                  ) : (
                    <div style={{ color: "#4b5563", fontSize: 13 }}>
                      {item.check_in_date} → {item.check_out_date} · {nights} đêm · {item.num_adults} khách
                    </div>
                  )}
                  <div style={{ color: "#4b5563", fontSize: 13 }}>
                    Tên khách: {item.guest_full_name || "—"}
                  </div>
                  <div style={{ color: "#4b5563", fontSize: 13 }}>
                    Số điện thoại: {item.guest_phone || "—"}
                  </div>
                  <div style={{ color: "#4b5563", fontSize: 13 }}>
                    Email: {item.guest_email || "—"}
                  </div>
                  {roomPricePerNight !== null && roomPricePerNight !== undefined && (
                    <div style={{ color: "#111827", fontSize: 13 }}>
                      Giá phòng: {formatRoomPrice(roomPricePerNight, displayCurrency)}/đêm
                    </div>
                  )}
                  {(totalPrice || amenitySurchargeVnd > 0) && (
                    <div style={{ color: "#111827", fontSize: 13, fontWeight: 600 }}>
                      Tổng tiền: {formatRoomPrice(totalPrice, displayCurrency)}
                    </div>
                  )}
                  {amenitySurchargeVnd > 0 && (
                    <div style={{ color: "#111827", fontSize: 13 }}>
                      Phụ phí tiện ích: +{formatVnd(amenitySurchargeVnd)}
                    </div>
                  )}
                  {amenities.length > 0 && (
                    <div style={{ color: "#111827", fontSize: 13 }}>
                      Tiện ích: {amenities.join(", ")}
                    </div>
                  )}
                </div>
                <div style={{ display: "flex", gap: 6, flexDirection: "column", alignItems: "stretch" }}>
                  {editingId === cartDisplayId ? (
                    <>
                      <button
                        onClick={() => saveCartItem(item)}
                        disabled={loadingId === cartDisplayId}
                        className="primary-btn"
                      >
                        {loadingId === cartDisplayId ? "Đang lưu..." : "Lưu thay đổi"}
                      </button>
                      <button
                        onClick={cancelEditing}
                        className="secondary-btn"
                      >
                        Hủy
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => startEditing(item)}
                      className="secondary-btn"
                    >
                      Đổi ngày / số khách
                    </button>
                  )}
                  <button
                    onClick={() => router.push(buildEditBookingUrl(item))}
                    className="secondary-btn"
                  >
                    Chỉnh dịch vụ
                  </button>
                  <button
                    onClick={() => handleDeleteCartItem(item)}
                    disabled={loadingId === cartDisplayId}
                    style={{
                      padding: "8px 12px",
                      borderRadius: 8,
                      border: "1px solid #ef4444",
                      background: "#fff1f2",
                      color: "#b91c1c",
                      cursor: loadingId === cartDisplayId ? "not-allowed" : "pointer",
                      fontWeight: 600,
                    }}
                  >
                    {loadingId === cartDisplayId ? "Đang xóa..." : "Xóa khỏi giỏ"}
                  </button>
                </div>
              </div>
              );
            })}
            </div>
          </div>
        )}
        {/* end items */}
      </main>
      <Footer />
    </div>
  );
};

export default CartPage;

