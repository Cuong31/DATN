import apiClient from './client';
import { API_ENDPOINTS } from '../config/api';

/**
 * Bookings API - CRUD Operations
 */

// GET - List all bookings (Admin) or user's bookings
export const getBookings = async (params = {}) => {
  try {
    const results = [];
    let url = API_ENDPOINTS.bookings.list;
    let first = true;

    while (url) {
      const response = await apiClient.get(url, first ? { params } : undefined);
      const data = response.data;

      if (Array.isArray(data)) {
        return { success: true, data };
      }

      if (data?.results) {
        results.push(...data.results);
        url = data.next;
        first = false;
        continue;
      }

      return { success: true, data };
    }

    return { success: true, data: results };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data || error.message,
    };
  }
};

// GET - Get user's bookings
export const getMyBookings = async () => {
  try {
    const response = await apiClient.get(API_ENDPOINTS.bookings.myBookings);
    return {
      success: true,
      data: response.data,
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data || error.message,
    };
  }
};

// GET - Get booking by ID
export const getBookingById = async (id) => {
  try {
    const response = await apiClient.get(API_ENDPOINTS.bookings.detail(id));
    return {
      success: true,
      data: response.data,
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data || error.message,
    };
  }
};

export const getBookingStayReview = async (id) => {
  try {
    const response = await apiClient.get(API_ENDPOINTS.bookings.stayReview(id));
    return {
      success: true,
      data: response.data,
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data || error.message,
    };
  }
};

// POST - Create new booking
export const createBooking = async (bookingData) => {
  try {
    const response = await apiClient.post(API_ENDPOINTS.bookings.create, bookingData);
    return {
      success: true,
      data: response.data,
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data || error.message,
    };
  }
};

// PUT/PATCH - Update booking
export const updateBooking = async (id, bookingData) => {
  try {
    const response = await apiClient.patch(API_ENDPOINTS.bookings.update(id), bookingData);
    return {
      success: true,
      data: response.data,
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data || error.message,
    };
  }
};

// POST - Cancel booking (custom action)
export const cancelBooking = async (id) => {
  try {
    const response = await apiClient.post(API_ENDPOINTS.bookings.cancel(id));
    return {
      success: true,
      data: response.data,
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data || error.message,
    };
  }
};

// DELETE - Cancel/Delete booking
export const deleteBooking = async (id) => {
  try {
    const response = await apiClient.delete(API_ENDPOINTS.bookings.delete(id));
    return {
      success: true,
      data: response.data,
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data || error.message,
    };
  }
};

// GET - Aggregate booking stats by customer (Admin)
export const getBookingCustomerStats = async () => {
  try {
    const response = await apiClient.get(API_ENDPOINTS.bookings.statsByCustomer);
    return {
      success: true,
      data: response.data,
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data || error.message,
    };
  }
};

