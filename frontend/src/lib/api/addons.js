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

export const getAddonRecommendations = async (params) => {
  try {
    const response = await apiClient.get(API_ENDPOINTS.addons.recommendations, { params });
    return { success: true, data: response.data };
  } catch (error) {
    return { success: false, error: error.response?.data || error.message };
  }
};

