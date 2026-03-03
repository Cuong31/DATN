import apiClient from './client';
import { API_ENDPOINTS } from '../config/api';

/**
 * Admin API - CRUD Operations for Rooms and Users
 */

// ========== ROOMS ==========

// GET - List all rooms (admin)
export const getAdminRooms = async (params = {}) => {
  try {
    const response = await apiClient.get('/admin/rooms/', { params });
    return {
      success: true,
      data: Array.isArray(response.data) ? response.data : response.data.results || [],
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data || error.message,
    };
  }
};

// GET - Get single room by ID
export const getAdminRoom = async (roomId) => {
  try {
    const response = await apiClient.get(`/admin/rooms/${roomId}/`);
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

// POST - Create new room
export const createAdminRoom = async (roomData) => {
  try {
    const response = await apiClient.post('/admin/rooms/', roomData);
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

// PUT - Update room
export const updateAdminRoom = async (roomId, roomData) => {
  try {
    const response = await apiClient.put(`/admin/rooms/${roomId}/`, roomData);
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

// PATCH - Partial update room
export const patchAdminRoom = async (roomId, roomData) => {
  try {
    const response = await apiClient.patch(`/admin/rooms/${roomId}/`, roomData);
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

// DELETE - Delete room
export const deleteAdminRoom = async (roomId) => {
  try {
    await apiClient.delete(`/admin/rooms/${roomId}/`);
    return {
      success: true,
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data || error.message,
    };
  }
};

// ========== USERS/CUSTOMERS ==========

// GET - List all users (admin)
export const getAdminUsers = async (params = {}) => {
  try {
    const response = await apiClient.get('/admin/users/', { params });
    return {
      success: true,
      data: Array.isArray(response.data) ? response.data : response.data.results || [],
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data || error.message,
    };
  }
};

// GET - Get single user by ID
export const getAdminUser = async (userId) => {
  try {
    const response = await apiClient.get(`/admin/users/${userId}/`);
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

// POST - Create new user
export const createAdminUser = async (userData) => {
  try {
    const response = await apiClient.post('/admin/users/', userData);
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

// PUT - Update user
export const updateAdminUser = async (userId, userData) => {
  try {
    const response = await apiClient.put(`/admin/users/${userId}/`, userData);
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

// PATCH - Partial update user
export const patchAdminUser = async (userId, userData) => {
  try {
    const response = await apiClient.patch(`/admin/users/${userId}/`, userData);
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

// DELETE - Delete user
export const deleteAdminUser = async (userId) => {
  try {
    await apiClient.delete(`/admin/users/${userId}/`);
    return {
      success: true,
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data || error.message,
    };
  }
};

