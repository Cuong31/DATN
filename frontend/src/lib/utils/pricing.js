// Price helpers shared across UI

// Compute base + delta for a room/room instance
export function computeDisplayPrice(room) {
  if (!room) return null;
  const base =
    room.base_price ||
    (room.room_type && room.room_type.base_price) ||
    room.price ||
    0;
  const delta =
    room.price_delta ||
    (room.meta && room.meta.price_delta) ||
    (room.room && room.room.price_delta) ||
    0;
  return Number(base) + Number(delta);
}

export const USD_TO_VND = 25000;

export function convertToVnd(value, currency = "USD") {
  if (value === null || value === undefined || Number.isNaN(value)) return null;
  const num = Number(value);
  const code = (currency || "USD").toUpperCase();
  if (code === "VND") return num;
  if (code === "USD") return num * USD_TO_VND;
  return num;
}

export function formatVnd(value) {
  if (value === null || value === undefined || Number.isNaN(value)) return "--";
  return `${new Intl.NumberFormat("vi-VN").format(Number(value))}đ`;
}

export function formatRoomPrice(value, currency = "USD") {
  const vnd = convertToVnd(value, currency);
  return formatVnd(vnd);
}

export function formatMoney(value, currency = "USD") {
  if (value === null || value === undefined || Number.isNaN(value)) return "--";
  return `${Number(value).toFixed(2)} ${currency}`;
}

export function sanitizeSurchargeLabel(label) {
  const raw = String(label || "").trim();
  if (!raw) return "";
  return raw
    .replace(/\(\s*\+\s*\$\s*[\d.,]+\s*\)/gi, "")
    .replace(/\$\s*[\d.,]+/g, "")
    .replace(/\(\s*usd\s*[\d.,]+\s*\)/gi, "")
    .replace(/\bUSD\b/gi, "")
    .replace(/\s{2,}/g, " ")
    .replace(/[;,]\s*$/g, "")
    .trim();
}

export function computeTotal({ pricePerNight, nights = 1, fees = 0 }) {
  if (pricePerNight === null || pricePerNight === undefined) return null;
  return Number(pricePerNight) * Number(nights) + Number(fees);
}

