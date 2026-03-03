import axios from 'axios';
import apiClient from './client';
import { API_CONFIG, API_ENDPOINTS } from '../config/api';

export const getAmenities = async () => {
  try {
    const results = [];
    const adminUrl = API_CONFIG?.amenities?.adminList;
    const isAdminAbsolute = typeof adminUrl === 'string' && adminUrl.startsWith('http');

    const fetchLoop = async (initialUrl, client) => {
      let url = initialUrl;
      while (url) {
        const response = await client.get(url, { withCredentials: true });
        const data = response.data;
        if (Array.isArray(data)) {
          results.push(...data);
          break;
        } else if (data?.results) {
          results.push(...data.results);
          url = data.next;
        } else {
          break;
        }
      }
    };

    // Try admin endpoint if configured
    if (isAdminAbsolute) {
      const base = adminUrl.endsWith('/') ? adminUrl : `${adminUrl}/`;
      const adminStart = `${base}?page_size=500`;
      try {
        await fetchLoop(adminStart, axios); // direct axios to avoid baseURL prepend
      } catch (e) {
        console.warn("Admin amenity fetch failed, fallback to public API", e?.message || e);
      }
    }

    // If nothing fetched from admin or not configured, fallback to public API
    if (results.length === 0) {
      const publicStart = `${API_ENDPOINTS.amenities.list}?page_size=500`;
      await fetchLoop(publicStart, apiClient);
    }

    return { success: true, data: results };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data || error.message,
    };
  }
};

export const getAmenityStats = async () => {
  try {
    const res = await apiClient.get(API_ENDPOINTS.amenities.stats);
    return { success: true, data: res.data };
  } catch (error) {
    return { success: false, error: error.response?.data || error.message };
  }
};

