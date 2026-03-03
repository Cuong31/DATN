"use client";
import React, { useEffect, useState } from "react";
import Navbar from "../../../shared/components/layout/Navbar";
import Footer from "../../../shared/components/layout/Footer";
import { createBooking } from "../../../lib/api/bookings";
import { useAuth } from "../../../lib/hooks/useAuth";
import { useCart } from "../../../lib/hooks/useCart";
import Link from "next/link";
import { formatRoomPrice } from "../../../lib/utils/pricing";

const CartPage = () => {
  const { authenticated } = useAuth();
  const { items, loading, error, fetchCart, removeItem } = useCart();
  const [loadingId, setLoadingId] = useState(null);
  const [depositAgree, setDepositAgree] = useState({});

  // mark from second item require deposit
  const normalizedItems = items.map((item, index) => ({
    ...item,
    require_deposit: index >= 1 ? true : item.require_deposit,
  }));

  // reset consent when cart changes
  useEffect(() => {
    setDepositAgree({});
  }, [items]);

  const handleCheckout = async (item) => {
    if (!authenticated) {
      alert("Vui lòng đăng nhập trước khi tạo booking.");
      return;
    }
    const key = item.cart_item_id || item.id;
    if (item.require_deposit && !depositAgree[key]) {
      alert("Phòng này cần cọc trước. Vui lòng tick đồng ý trước khi đặt.");
      return;
    }
    setLoadingId(key);
    const payload = {
      room_type_id: Number(item.room_type_id),
      room_id: item.room_id ? Number(item.room_id) : null,
      guest_full_name: item.guest_full_name,
      guest_email: item.guest_email,
      guest_phone: item.guest_phone,
      check_in_date: item.check_in_date,
      check_out_date: item.check_out_date,
      num_adults: Number(item.num_adults) || 1,
      num_children: Number(item.num_children) || 0,
      special_request: item.special_request || "",
      currency: "USD",
    };
    const res = await createBooking(payload);
    if (res.success) {
      alert(`Đã tạo đặt phòng #${res.data.booking_id || res.data.id}`);
      await removeItem(key);
    } else {
      alert(res.error?.message || res.error?.detail || "Tạo đặt phòng thất bại");
    }
    setLoadingId(null);
  };

  return (
    <div className="cart-page">
      <Navbar />
      <main style={{ maxWidth: 1100, margin: "0 auto", padding: "24px 16px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
          <h1 style={{ fontSize: 24, fontWeight: 700, margin: 0 }}>Giỏ đặt phòng</h1>
          <button
            onClick={fetchCart}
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

        {!loading && normalizedItems.length === 0 && (
          <p style={{ marginTop: 16 }}>
            Giỏ trống. Hãy đặt phòng, hệ thống sẽ tự lưu vào giỏ sau khi đặt thành công.
            {" "}
            <Link href="/home" style={{ color: "#2563eb" }}>Về trang chủ</Link>
          </p>
        )}

        {!loading && normalizedItems.length > 0 && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 12 }}>
            {normalizedItems.map((item, index) => {
              const key = item.cart_item_id || item.id;
              const roomTypeName =
                item.room_type?.name ||
                item.room?.room_type?.name ||
                item.room_name ||
                null;
              const roomTypeId =
                item.room_type_id ?? item.room?.room_type?.room_type_id ?? null;
              return (
              <div
                key={key}
                style={{
                  border: "1px solid #e5e7eb",
                  borderRadius: 10,
                  padding: 12,
                  display: "grid",
                  gridTemplateColumns: "1fr auto",
                  gap: 8,
                }}
              >
                <div>
                  <div style={{ fontWeight: 700 }}>
                    {roomTypeName ||
                      (roomTypeId ? `Loại phòng ${roomTypeId}` : "Loại phòng —")}{" "}
                    {item.room?.room_number
                      ? `(Phòng #${item.room.room_number})`
                      : item.room_id
                      ? `(Phòng #${item.room_id})`
                      : ""}
                  </div>
                  <div style={{ color: "#4b5563", fontSize: 13 }}>
                    {item.check_in_date} → {item.check_out_date} · {item.num_adults} khách
                  </div>
                  <div style={{ color: "#4b5563", fontSize: 13 }}>
                    Khách: {item.guest_full_name || "—"} · {item.guest_phone || "—"}
                  </div>
                  {item.price_snapshot && (
                    <div style={{ color: "#111827", fontSize: 13, fontWeight: 600 }}>
                      Giá tham chiếu: {formatRoomPrice(item.price_snapshot, item.currency || "USD")}
                    </div>
                  )}
                  {item.special_request && (
                    <div style={{ color: "#111827", fontSize: 13 }}>
                      Yêu cầu: {item.special_request}
                    </div>
                  )}
                  {item.require_deposit && (
                    <label style={{ display: "flex", gap: 6, alignItems: "center", marginTop: 6, color: "#b91c1c", fontWeight: 600 }}>
                      <input
                        type="checkbox"
                        checked={!!depositAgree[key]}
                        onChange={(e) =>
                          setDepositAgree((prev) => ({
                            ...prev,
                            [key]: e.target.checked,
                          }))
                        }
                      />
                      Phòng này cần cọc trước (bắt buộc tick để đặt)
                    </label>
                  )}
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                  <button
                    onClick={() => handleCheckout(item)}
                    disabled={
                      loadingId === key ||
                      (item.require_deposit && !depositAgree[key])
                    }
                    style={{
                      padding: "8px 12px",
                      borderRadius: 8,
                      border: "none",
                      background: "#2563eb",
                      color: "#fff",
                      cursor:
                        loadingId === key ||
                        (item.require_deposit && !depositAgree[key])
                          ? "not-allowed"
                          : "pointer",
                    }}
                  >
                    {loadingId === key ? "Đang tạo..." : "Tạo đặt phòng"}
                  </button>
                  <button
                    onClick={() => removeItem(key)}
                    style={{
                      padding: "8px 12px",
                      borderRadius: 8,
                      border: "1px solid #e5e7eb",
                      background: "#fff",
                      cursor: "pointer",
                    }}
                  >
                    Xóa
                  </button>
                </div>
              </div>
              );
            })}
          </div>
        )}
        {/* end items */}
        {normalizedItems.length > 0 && (
            <button
              onClick={async () => {
                // remove all
                for (const it of normalizedItems) {
                  await removeItem(it.cart_item_id || it.id);
                }
              }}
              style={{
                padding: "8px 12px",
                borderRadius: 8,
                border: "1px solid #e5e7eb",
                background: "#fff",
                cursor: "pointer",
              }}
            >
              Xóa hết
            </button>
          )}
      </main>
      <Footer />
    </div>
  );
};

export default CartPage;

