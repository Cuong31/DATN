import apiClient from "./client";

const BASE = "/cart-items/";

export const listCartItems = async () => {
  try {
    const res = await apiClient.get(BASE);
    return { success: true, data: res.data };
  } catch (error) {
    return { success: false, error: error.response?.data || error.message };
  }
};

export const addCartItem = async (payload) => {
  try {
    const res = await apiClient.post(BASE, payload);
    return { success: true, data: res.data };
  } catch (error) {
    return { success: false, error: error.response?.data || error.message };
  }
};

export const updateCartItem = async (id, payload) => {
  try {
    const res = await apiClient.patch(`${BASE}${id}/`, payload);
    return { success: true, data: res.data };
  } catch (error) {
    return { success: false, error: error.response?.data || error.message };
  }
};

export const deleteCartItem = async (id) => {
  try {
    const res = await apiClient.delete(`${BASE}${id}/`);
    return { success: true, data: res.data };
  } catch (error) {
    return { success: false, error: error.response?.data || error.message };
  }
};

