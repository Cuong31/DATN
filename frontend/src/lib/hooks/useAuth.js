"use client";
import { useState, useEffect } from 'react';
import { login, register, logout, getCurrentUser, isAuthenticated, getStoredUser } from '../api/auth';

/**
 * Custom hook for Authentication
 */
export const useAuth = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    // Check if user is authenticated on mount
    const checkAuth = async () => {
      if (isAuthenticated()) {
        const storedUser = getStoredUser();
        if (storedUser) {
          setUser(storedUser);
          setAuthenticated(true);
        } else {
          // Try to fetch current user
          const result = await getCurrentUser();
          if (result.success) {
            setUser(result.data);
            setAuthenticated(true);
            if (typeof window !== 'undefined') {
              localStorage.setItem('user', JSON.stringify(result.data));
            }
          } else {
            // Token invalid, clear storage
            if (typeof window !== 'undefined') {
              localStorage.removeItem('access_token');
              localStorage.removeItem('refresh_token');
            }
          }
        }
      }
      setLoading(false);
    };

    checkAuth();
  }, []);

  const handleLogin = async (credentials) => {
    setLoading(true);
    const result = await login(credentials);
    if (result.success) {
      setUser(result.data.user);
      setAuthenticated(true);
    }
    setLoading(false);
    return result;
  };

  const handleRegister = async (userData) => {
    setLoading(true);
    const result = await register(userData);
    setLoading(false);
    return result;
  };

  const handleLogout = async () => {
    setLoading(true);
    await logout();
    setUser(null);
    setAuthenticated(false);
    setLoading(false);
  };

  return {
    user,
    authenticated,
    loading,
    login: handleLogin,
    register: handleRegister,
    logout: handleLogout,
  };
};

