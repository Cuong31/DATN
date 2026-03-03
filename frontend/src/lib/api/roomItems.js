import apiClient from './client';

const BASE = '/room-items/';
const STATS = '/room-items/stats/';

export const listRoomItems = async () => {
  try {
    const res = await apiClient.get(BASE);
    return { success: true, data: res.data };
  } catch (error) {
    return { success: false, error: error.response?.data || error.message };
  }
};

export const createRoomItem = async (payload) => {
  try {
    const res = await apiClient.post(BASE, payload);
    return { success: true, data: res.data };
  } catch (error) {
    return { success: false, error: error.response?.data || error.message };
  }
};

export const updateRoomItem = async (id, payload) => {
  try {
    const res = await apiClient.patch(`${BASE}${id}/`, payload);
    return { success: true, data: res.data };
  } catch (error) {
    return { success: false, error: error.response?.data || error.message };
  }
};

export const deleteRoomItem = async (id) => {
  try {
    const res = await apiClient.delete(`${BASE}${id}/`);
    return { success: true, data: res.data };
  } catch (error) {
    return { success: false, error: error.response?.data || error.message };
  }
};

export const getRoomStats = async () => {
  try {
    const res = await apiClient.get(STATS);
    return { success: true, data: res.data };
  } catch (error) {
    return { success: false, error: error.response?.data || error.message };
  }
};

