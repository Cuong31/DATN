import apiClient from './client';
import { API_ENDPOINTS } from '../config/api';

/**
 * Reviews API - CRUD Operations
 */

// GET - List all reviews
export const getReviews = async (params = {}) => {
  try {
    const response = await apiClient.get(API_ENDPOINTS.reviews.list, { params });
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

// GET - Get reviews by room ID
export const getReviewsByRoom = async (roomId) => {
  try {
    const response = await apiClient.get(API_ENDPOINTS.reviews.byRoom(roomId));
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

// GET - Get review by ID
export const getReviewById = async (id) => {
  try {
    const response = await apiClient.get(API_ENDPOINTS.reviews.detail(id));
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

// POST - Create new review
export const createReview = async (reviewData) => {
  try {
    const response = await apiClient.post(API_ENDPOINTS.reviews.create, reviewData);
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

// PUT/PATCH - Update review
export const updateReview = async (id, reviewData) => {
  try {
    const response = await apiClient.patch(API_ENDPOINTS.reviews.update(id), reviewData);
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

// DELETE - Delete review
export const deleteReview = async (id) => {
  try {
    const response = await apiClient.delete(API_ENDPOINTS.reviews.delete(id));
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

