const CART_KEY = "hotel_cart";

const safeParse = (value) => {
  try {
    return JSON.parse(value) || [];
  } catch {
    return [];
  }
};

export const getCart = () => {
  if (typeof window === "undefined") return [];
  const raw = window.localStorage.getItem(CART_KEY);
  return safeParse(raw);
};

const saveCart = (items) => {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(CART_KEY, JSON.stringify(items));
};

export const addToCart = (item) => {
  const current = getCart();
  const withId = { ...item, id: item.id || Date.now() };
  current.push(withId);
  saveCart(current);
  return withId.id;
};

export const removeFromCart = (id) => {
  const current = getCart();
  const next = current.filter((i) => i.id !== id);
  saveCart(next);
  return next;
};

export const clearCart = () => {
  saveCart([]);
};

