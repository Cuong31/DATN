"use client";
import { useEffect, useState } from "react";
import { getAmenities } from "../api/amenities";

export const useAmenities = () => {
  const [amenities, setAmenities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchAmenities = async () => {
    setLoading(true);
    const res = await getAmenities();
    if (res.success) {
      setAmenities(res.data || []);
      setError(null);
    } else {
      setError(res.error);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchAmenities();
  }, []);

  return { amenities, loading, error, refetch: fetchAmenities };
};

