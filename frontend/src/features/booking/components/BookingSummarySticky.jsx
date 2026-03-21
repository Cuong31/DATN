"use client";
import React, { useMemo } from "react";
import { computeDisplayPrice, computeTotal, convertToVnd, formatRoomPrice, formatVnd } from "../../../lib/utils/pricing";

const BookingSummarySticky = ({
  room,
  checkIn,
  checkOut,
  guests,
  totalPrice = null,
  currency: currencyOverride = null,
  amenitySurchargeVnd = 0,
  pricing = null,
  roomLabel = null,
  primaryActionLabel = null,
  onPrimaryAction = null,
  primaryDisabled = false,
  secondaryActionLabel = null,
  onSecondaryAction = null,
  footnote = "",
}) => {
  const nights = useMemo(() => {
    if (!checkIn || !checkOut) return 1;
    const start = new Date(checkIn);
    const end = new Date(checkOut);
    const diff = (end - start) / (1000 * 60 * 60 * 24);
    return diff > 0 ? diff : 1;
  }, [checkIn, checkOut]);

  const pricePerNight = computeDisplayPrice(room);
  const total = computeTotal({ pricePerNight, nights, fees: 0 });
  const currency = currencyOverride || room?.currency || "USD";
  const fallbackTotalVnd = (convertToVnd(total || 0, currency) || 0) + Number(amenitySurchargeVnd || 0);
  const displayTotal = totalPrice != null ? formatRoomPrice(totalPrice, currency) : formatVnd(fallbackTotalVnd);
  const effectivePricing = pricing
    ? {
        roomSubtotal: Number(pricing.room_subtotal || 0),
        addonSubtotal: Number(pricing.addon_subtotal || 0),
        taxFee: Number(pricing.tax_fee || 0),
        grandTotal: Number(pricing.grand_total || 0),
        currency: pricing.currency || currency,
      }
    : null;

  return (
    <aside className="stay-summary-sticky" style={{ display: "grid", gap: 12 }}>
      <h4 className="stay-summary-title">Tóm tắt giá</h4>
      <div className="stay-summary-room">{roomLabel || room?.name || "Phòng"}</div>
      <div className="stay-summary-meta">
        👤 {guests || room?.max_adults || 2} khách
      </div>
      <div className="stay-summary-meta">
        {checkIn || "--"} → {checkOut || "--"} ({nights} đêm)
      </div>
      <div className="stay-summary-row stay-summary-row-strong">
        <span>Giá/đêm</span>
        <span>{formatRoomPrice(pricePerNight, currency)}</span>
      </div>
      <div className="stay-summary-row">
        <span>Số đêm</span>
        <span>{nights}</span>
      </div>
      {effectivePricing ? (
        <>
          <div className="stay-summary-row">
            <span>Tiền phòng</span>
            <span>{formatRoomPrice(effectivePricing.roomSubtotal, effectivePricing.currency)}</span>
          </div>
          <div className="stay-summary-row">
            <span>Dịch vụ bổ sung</span>
            <span>{formatRoomPrice(effectivePricing.addonSubtotal, effectivePricing.currency)}</span>
          </div>
          <div className="stay-summary-row">
            <span>Thuế / phí</span>
            <span>{formatRoomPrice(effectivePricing.taxFee, effectivePricing.currency)}</span>
          </div>
          <div className="stay-summary-row stay-summary-total">
            <span>Tổng</span>
            <span>{formatRoomPrice(effectivePricing.grandTotal, effectivePricing.currency)}</span>
          </div>
        </>
      ) : (
        <>
          {Number(amenitySurchargeVnd || 0) > 0 && (
            <div className="stay-summary-row">
              <span>Tiện ích thêm</span>
              <span>+{formatVnd(amenitySurchargeVnd)}</span>
            </div>
          )}
          <div className="stay-summary-row stay-summary-total">
            <span>Tổng</span>
            <span>{displayTotal}</span>
          </div>
        </>
      )}
      {footnote ? (
        <div style={{ fontSize: 13, color: "#6b7280", lineHeight: 1.5 }}>
          {footnote}
        </div>
      ) : null}
      {primaryActionLabel && typeof onPrimaryAction === "function" ? (
        <button
          type="button"
          className="stay-continue-btn"
          onClick={onPrimaryAction}
          disabled={primaryDisabled}
        >
          {primaryActionLabel}
        </button>
      ) : null}
      {secondaryActionLabel && typeof onSecondaryAction === "function" ? (
        <button
          type="button"
          className="secondary-btn"
          onClick={onSecondaryAction}
          style={{ width: "100%" }}
        >
          {secondaryActionLabel}
        </button>
      ) : null}
    </aside>
  );
};

export default BookingSummarySticky;

