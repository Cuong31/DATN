// API Configuration
export const API_CONFIG = {
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api',
  timeout: parseInt(process.env.NEXT_PUBLIC_API_TIMEOUT || '30000', 10),
  headers: {
    'Content-Type': 'application/json',
  },
  amenities: {
    list: '/amenities/',
    adminList: process.env.NEXT_PUBLIC_AMENITY_URL || 'http://localhost:8000/admin/api/amenity/',
  },
};

// API Endpoints
export const API_ENDPOINTS = {
  // Auth
  auth: {
    login: '/auth/login/',
    register: '/auth/register/',
    logout: '/auth/logout/',
    refresh: '/auth/refresh/',
    me: '/auth/me/',
  },
  // Rooms
  rooms: {
    list: '/rooms/',
    detail: (id) => `/rooms/${id}/`,
    byType: (id) => `/rooms/${id}/rooms/`,
    create: '/rooms/',
    update: (id) => `/rooms/${id}/`,
    delete: (id) => `/rooms/${id}/`,
    search: '/rooms/search/',
  },
  // Bookings
  bookings: {
    list: '/bookings/',
    detail: (id) => `/bookings/${id}/`,
    stayReview: (id) => `/bookings/${id}/stay-review/`,
    create: '/bookings/',
    update: (id) => `/bookings/${id}/`,
    delete: (id) => `/bookings/${id}/`,
    myBookings: '/bookings/my/',
    cancel: (id) => `/bookings/${id}/cancel/`,
    statsByCustomer: '/bookings/stats-by-customer/',
  },
  // Reviews
  reviews: {
    list: '/reviews/',
    detail: (id) => `/reviews/${id}/`,
    create: '/reviews/',
    update: (id) => `/reviews/${id}/`,
    delete: (id) => `/reviews/${id}/`,
    byRoom: (roomId) => `/reviews/room/${roomId}/`,
  },
  // Amenities
  amenities: {
    list: '/amenities/',
    adminList: '/admin/api/amenity/',
    stats: '/amenities/stats/',
  },
  // Addons
  addons: {
    list: '/addons/',
    available: '/addons/available/',
    recommendations: '/addons/recommendations/',
    roomTypeMap: '/room-type-addons/',
  },
  // Booking sessions
  bookingSessions: {
    create: '/booking-sessions/',
    detail: (id) => `/booking-sessions/${id}/`,
  },
  addonEvents: {
    create: '/addon-events/',
  },
  // Users
  users: {
    list: '/users/',
    detail: (id) => `/users/${id}/`,
    update: (id) => `/users/${id}/`,
    profile: '/users/profile/',
  },
};

