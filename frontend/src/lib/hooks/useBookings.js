"use client";
import { useState, useEffect } from 'react';
import { getBookings, getMyBookings, getBookingById, createBooking, updateBooking, deleteBooking } from '../api/bookings';

/**
 * Custom hook for Bookings operations
 */
export const useBookings = (useMyBookings = false) => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchBookings = async () => {
    setLoading(true);
    setError(null);
    const result = useMyBookings ? await getMyBookings() : await getBookings();
    if (result.success) {
      setBookings(Array.isArray(result.data) ? result.data : result.data.results || []);
    } else {
      setError(result.error);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchBookings();
  }, [useMyBookings]);

  const create = async (bookingData) => {
    setLoading(true);
    setError(null);
    const result = await createBooking(bookingData);
    if (result.success) {
      await fetchBookings(); // Refresh list
    } else {
      setError(result.error);
    }
    setLoading(false);
    return result;
  };

  const update = async (id, bookingData) => {
    setLoading(true);
    setError(null);
    const result = await updateBooking(id, bookingData);
    if (result.success) {
      await fetchBookings(); // Refresh list
    } else {
      setError(result.error);
    }
    setLoading(false);
    return result;
  };

  const remove = async (id) => {
    setLoading(true);
    setError(null);
    const result = await deleteBooking(id);
    if (result.success) {
      await fetchBookings(); // Refresh list
    } else {
      setError(result.error);
    }
    setLoading(false);
    return result;
  };

  return {
    bookings,
    loading,
    error,
    create,
    update,
    remove,
    refetch: fetchBookings,
  };
};

/**
 * Custom hook for single booking
 */
export const useBooking = (id) => {
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }

    const fetchBooking = async () => {
      setLoading(true);
      setError(null);
      const result = await getBookingById(id);
      if (result.success) {
        setBooking(result.data);
      } else {
        setError(result.error);
      }
      setLoading(false);
    };

    fetchBooking();
  }, [id]);

  return { booking, loading, error };
};

