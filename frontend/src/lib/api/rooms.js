import apiClient from './client';
import { API_ENDPOINTS } from '../config/api';

/**
 * Rooms API - CRUD Operations
 */

// GET - List all rooms
export const getRooms = async (params = {}) => {
  try {
    const response = await apiClient.get(API_ENDPOINTS.rooms.list, { params });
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

// GET - Rooms by RoomType
export const getRoomsByType = async (roomTypeId) => {
  try {
    const response = await apiClient.get(API_ENDPOINTS.rooms.byType(roomTypeId));
    return { success: true, data: response.data };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data || error.message,
    };
  }
};

// GET - Get room by ID
export const getRoomById = async (id) => {
  try {
    const response = await apiClient.get(API_ENDPOINTS.rooms.detail(id));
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

// POST - Create new room (Admin only)
export const createRoom = async (roomData) => {
  try {
    const response = await apiClient.post(API_ENDPOINTS.rooms.create, roomData);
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

// PUT/PATCH - Update room (Admin only)
export const updateRoom = async (id, roomData) => {
  try {
    const response = await apiClient.patch(API_ENDPOINTS.rooms.update(id), roomData);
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

// DELETE - Delete room (Admin only)
export const deleteRoom = async (id) => {
  try {
    const response = await apiClient.delete(API_ENDPOINTS.rooms.delete(id));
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

// GET - Search rooms
export const searchRooms = async (searchParams) => {
  try {
    const response = await apiClient.get(API_ENDPOINTS.rooms.search, {
      params: searchParams,
    });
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

