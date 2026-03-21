import apiClient from './client';
import { API_ENDPOINTS } from '../config/api';

export const createBookingSession = async (payload) => {
  try {
    const response = await apiClient.post(API_ENDPOINTS.bookingSessions.create, payload);
    return { success: true, data: response.data };
  } catch (error) {
    return { success: false, error: error.response?.data || error.message };
  }
};

export const logAddonEvent = async (payload) => {
  try {
    const response = await apiClient.post(API_ENDPOINTS.addonEvents.create, payload);
    return { success: true, data: response.data };
  } catch (error) {
    return { success: false, error: error.response?.data || error.message };
  }
};

export const getAvailableAddons = async (params) => {
  try {
    const response = await apiClient.get(API_ENDPOINTS.addons.available, { params });
    return { success: true, data: response.data };
  } catch (error) {
    return { success: false, error: error.response?.data || error.message };
  }
};

export const listAddons = async () => {
  try {
    const rows = [];
    let nextUrl = `${API_ENDPOINTS.addons.list}?page_size=500`;

    while (nextUrl) {
      const response = await apiClient.get(nextUrl);
      const data = response.data;
      if (Array.isArray(data)) {
        rows.push(...data);
        nextUrl = null;
      } else if (Array.isArray(data?.results)) {
        rows.push(...data.results);
        nextUrl = data.next || null;
      } else {
        nextUrl = null;
      }
    }

    return { success: true, data: rows };
  } catch (error) {
    return { success: false, error: error.response?.data || error.message };
  }
};

export const getAddonRecommendations = async (params) => {
  try {
    const response = await apiClient.get(API_ENDPOINTS.addons.recommendations, { params });
    return { success: true, data: response.data };
  } catch (error) {
    return { success: false, error: error.response?.data || error.message };
  }
};

