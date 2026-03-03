"use client";
import { useEffect, useState, useCallback } from "react";
import { listCartItems, addCartItem, deleteCartItem } from "../api/cart";

export const useCart = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchCart = useCallback(async () => {
    setLoading(true);
    const res = await listCartItems();
    if (res.success) {
      const data = Array.isArray(res.data) ? res.data : res.data.results || [];
      setItems(data);
      setError(null);
    } else {
      setError(res.error);
    }
    setLoading(false);
  }, []);

  const addItem = useCallback(
    async (payload) => {
      const res = await addCartItem(payload);
      if (res.success) {
        await fetchCart();
      }
      return res;
    },
    [fetchCart]
  );

  const removeItem = useCallback(
    async (id) => {
      const res = await deleteCartItem(id);
      if (res.success) {
        await fetchCart();
      }
      return res;
    },
    [fetchCart]
  );

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  return { items, loading, error, fetchCart, addItem, removeItem };
};

