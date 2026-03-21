import axios from 'axios';
import { API_CONFIG } from '../config/api';

const PUBLIC_GET_PREFIXES = ["/rooms/", "/amenities/", "/addons/", "/reviews/", "/hotels/"];
const PROTECTED_GET_PREFIXES = [
  "/amenities/stats/",
  "/admin-reports/",
  "/bookings/stats-by-customer/",
  "/users/",
  "/audit-logs/",
];

const getRequestPath = (url) => String(url || "").replace(/^https?:\/\/[^/]+/i, "");

const isPublicGetRequest = (config) => {
  const method = String(config?.method || "get").toLowerCase();
  if (method !== "get") return false;
  const path = getRequestPath(config?.url);
  if (PROTECTED_GET_PREFIXES.some((prefix) => path.startsWith(prefix))) {
    return false;
  }
  return PUBLIC_GET_PREFIXES.some((prefix) => path.startsWith(prefix));
};

// Create axios instance
const apiClient = axios.create({
  baseURL: API_CONFIG.baseURL,
  timeout: API_CONFIG.timeout,
  headers: API_CONFIG.headers,
});

// Request interceptor - Add auth token if available
apiClient.interceptors.request.use(
  (config) => {
    const skipAuth = config?.__skipAuth === true;
    // Get token from localStorage or cookies
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('access_token');
      if (token && !skipAuth) {
        config.headers.Authorization = `Bearer ${token}`;
      } else if (config?.headers?.Authorization) {
        delete config.headers.Authorization;
      }
    }
    
    // Log request for debugging (only in development)
    if (process.env.NODE_ENV === 'development') {
      console.log('API Request:', {
        method: config.method?.toUpperCase(),
        url: `${config.baseURL}${config.url}`,
        data: config.data,
      });
    }
    
    return config;
  },
  (error) => {
    console.error('Request error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor - Handle errors and token refresh
apiClient.interceptors.response.use(
  (response) => {
    // Log successful response for debugging
    if (process.env.NODE_ENV === 'development') {
      console.log('API Response:', {
        status: response.status,
        url: response.config.url,
        data: response.data,
      });
    }
    return response;
  },
  async (error) => {
    // Log error for debugging
    if (process.env.NODE_ENV === 'development') {
      console.error('API Error:', {
        status: error.response?.status,
        statusText: error.response?.statusText,
        url: error.config?.url,
        data: error.response?.data,
        message: error.message,
      });
    }
    
    const originalRequest = error.config || {};
    const status = error.response?.status;
    const errorData = error.response?.data || {};
    const requestUrl = String(originalRequest?.url || "");
    const isRefreshRequest = requestUrl.includes('/auth/refresh/');
    const isTokenInvalid =
      errorData?.code === "token_not_valid" ||
      String(errorData?.detail || "").toLowerCase().includes("token");

    // Handle 401 Unauthorized - Token expired
    if (status === 401 && !originalRequest._retry && !isRefreshRequest) {
      originalRequest._retry = true;

      try {
        if (typeof window === 'undefined') {
          return Promise.reject(error);
        }
        // Access token was rejected by backend.
        if (isTokenInvalid) {
          localStorage.removeItem('access_token');
        }
        // Try to refresh token
        const refreshToken = localStorage.getItem('refresh_token');
        if (refreshToken) {
          const response = await axios.post(
            `${API_CONFIG.baseURL}/auth/refresh/`,
            { refresh: refreshToken }
          );
          const { access } = response.data;
          localStorage.setItem('access_token', access);
          originalRequest.headers = originalRequest.headers || {};
          originalRequest.headers.Authorization = `Bearer ${access}`;
          return apiClient(originalRequest);
        }
      } catch (refreshError) {
        // Refresh failed: clear bad tokens and try public GET without auth once.
        if (typeof window !== 'undefined') {
          localStorage.removeItem('access_token');
          localStorage.removeItem('refresh_token');
          if (isPublicGetRequest(originalRequest)) {
            originalRequest.__skipAuth = true;
            if (originalRequest?.headers?.Authorization) {
              delete originalRequest.headers.Authorization;
            }
            return apiClient(originalRequest);
          }
          // Protected endpoints should not be retried anonymously.
          window.location.href = '/login';
        }
        return Promise.reject(refreshError);
      }

      // No refresh token: allow one anonymous retry for GET (public endpoints).
      if (typeof window !== 'undefined') {
        if (isPublicGetRequest(originalRequest)) {
          originalRequest.__skipAuth = true;
          if (originalRequest?.headers?.Authorization) {
            delete originalRequest.headers.Authorization;
          }
          return apiClient(originalRequest);
        }
        // Protected endpoints should redirect to login when no valid token remains.
        window.location.href = '/login';
      }
    }

    return Promise.reject(error);
  }
);

export default apiClient;

