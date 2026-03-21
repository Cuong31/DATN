"use client";
import { useState, useEffect } from 'react';
import { getRooms, getRoomById, searchRooms, getRoomsByType } from '../api/rooms';

/**
 * Custom hook for Rooms operations
 */
export const useRooms = (initialParams = {}) => {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const paramsKey = JSON.stringify(initialParams || {});

  const fetchRooms = async (params = {}) => {
    setLoading(true);
    setError(null);
    const result = await getRooms(params);
    if (result.success) {
      setRooms(Array.isArray(result.data) ? result.data : result.data.results || []);
    } else {
      setError(result.error);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchRooms(initialParams);
  }, [paramsKey]);

  return {
    rooms,
    loading,
    error,
    refetch: (params = initialParams) => fetchRooms(params),
    search: async (searchParams) => {
      setLoading(true);
      setError(null);
      const result = await searchRooms(searchParams);
      if (result.success) {
        setRooms(Array.isArray(result.data) ? result.data : result.data.results || []);
      } else {
        setError(result.error);
      }
      setLoading(false);
    },
  };
};

/**
 * Custom hook for single room
 */
export const useRoom = (id) => {
  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }

    const fetchRoom = async () => {
      setLoading(true);
      setError(null);
      const result = await getRoomById(id);
      if (result.success) {
        setRoom(result.data);
      } else {
        setError(result.error);
      }
      setLoading(false);
    };

    fetchRoom();
  }, [id]);

  return { room, loading, error };
};

/**
 * Custom hook for rooms belonging to a room type
 */
export const useRoomsByType = (roomTypeId) => {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!roomTypeId) {
      setLoading(false);
      return;
    }
    const fetchRooms = async () => {
      setLoading(true);
      setError(null);
      const result = await getRoomsByType(roomTypeId);
      if (result.success) {
        setRooms(result.data || []);
      } else {
        setError(result.error);
      }
      setLoading(false);
    };
    fetchRooms();
  }, [roomTypeId]);

  return { rooms, loading, error };
};

