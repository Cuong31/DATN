import apiClient from './client';
import { API_ENDPOINTS, API_CONFIG } from '../config/api';

/**
 * Authentication API
 */

// POST - Login
export const login = async (credentials) => {
  try {
    const response = await apiClient.post(API_ENDPOINTS.auth.login, credentials);
    const { access, refresh, user } = response.data;

    // Store tokens in localStorage
    if (typeof window !== 'undefined') {
      localStorage.setItem('access_token', access);
      localStorage.setItem('refresh_token', refresh);
      localStorage.setItem('user', JSON.stringify(user));
    }

    return {
      success: true,
      data: { access, refresh, user },
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data || error.message,
    };
  }
};

// POST - Register
export const register = async (userData) => {
  try {
    console.log('Registering user with data:', userData);
    console.log('API endpoint:', API_ENDPOINTS.auth.register);
    console.log('Full URL:', `${API_CONFIG.baseURL}${API_ENDPOINTS.auth.register}`);
    
    const response = await apiClient.post(API_ENDPOINTS.auth.register, userData);
    console.log('Registration success:', response.data);
    return {
      success: true,
      data: response.data,
    };
  } catch (error) {
    console.error('Registration error details:', {
      message: error.message,
      response: error.response?.data,
      status: error.response?.status,
      statusText: error.response?.statusText,
      code: error.code,
    });
    
    // Xử lý network error
    if (error.code === 'ERR_NETWORK' || error.message === 'Network Error' || error.message?.includes('ERR_CONNECTION_REFUSED')) {
      return {
        success: false,
        error: {
          message: 'Network Error',
          detail: 'Cannot connect to Django backend. Please make sure the server is running at http://localhost:8000',
        },
        status: null,
      };
    }
    
    return {
      success: false,
      error: error.response?.data || { message: error.message },
      status: error.response?.status,
    };
  }
};

// POST - Logout
export const logout = async () => {
  try {
    await apiClient.post(API_ENDPOINTS.auth.logout);
    
    // Clear tokens from localStorage
    if (typeof window !== 'undefined') {
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      localStorage.removeItem('user');
    }

    return {
      success: true,
    };
  } catch (error) {
    // Even if API call fails, clear local storage
    if (typeof window !== 'undefined') {
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      localStorage.removeItem('user');
    }
    return {
      success: true, // Still return success to clear local state
    };
  }
};

// GET - Get current user
export const getCurrentUser = async () => {
  try {
    const response = await apiClient.get(API_ENDPOINTS.auth.me);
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

// Helper - Check if user is authenticated
export const isAuthenticated = () => {
  if (typeof window === 'undefined') return false;
  return !!localStorage.getItem('access_token');
};

// Helper - Get stored user
export const getStoredUser = () => {
  if (typeof window === 'undefined') return null;
  const userStr = localStorage.getItem('user');
  return userStr ? JSON.parse(userStr) : null;
};

