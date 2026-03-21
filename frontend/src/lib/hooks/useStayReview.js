"use client";
import { useEffect, useState } from "react";
import { getBookingStayReview } from "../api/bookings";

export const useStayReview = (bookingId) => {
  const [stayReview, setStayReview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadStayReview = async () => {
    if (!bookingId || bookingId === "undefined" || bookingId === "null") {
      setLoading(false);
      return;
    }
    setLoading(true);
    const res = await getBookingStayReview(bookingId);
    if (res.success) {
      setStayReview(res.data);
      setError(null);
    } else {
      setError(res.error);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadStayReview();
  }, [bookingId]);

  return { stayReview, loading, error, setStayReview, reload: loadStayReview };
};

