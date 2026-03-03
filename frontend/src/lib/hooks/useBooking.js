"use client";
import { useEffect, useState } from "react";
import { getBookingById } from "../api/bookings";

export const useBooking = (id) => {
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!id || id === "undefined" || id === "null") {
      setLoading(false);
      return;
    }
    (async () => {
      setLoading(true);
      const res = await getBookingById(id);
      if (res.success) {
        setBooking(res.data);
        setError(null);
      } else {
        setError(res.error);
      }
      setLoading(false);
    })();
  }, [id]);

  return { booking, loading, error };
};

