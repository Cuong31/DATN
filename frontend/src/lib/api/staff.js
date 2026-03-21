import apiClient from "./client";

const HOUSEKEEPING = "/staff-housekeeping/";
const PAYMENTS = "/staff-payments/";
const SERVICES = "/staff-services/";
const GUEST_INFO = "/staff-guest-info/";
const GUEST_CLUSTER_INSIGHTS = "/staff-guest-info/cluster-insights/";

export const listHousekeeping = async () => {
  try {
    const res = await apiClient.get(HOUSEKEEPING);
    return { success: true, data: res.data };
  } catch (error) {
    return { success: false, error: error.response?.data || error.message };
  }
};

export const upsertHousekeeping = async (payload) => {
  try {
    const res = await apiClient.post(HOUSEKEEPING, payload);
    return { success: true, data: res.data };
  } catch (error) {
    return { success: false, error: error.response?.data || error.message };
  }
};

export const listPayments = async () => {
  try {
    const res = await apiClient.get(PAYMENTS);
    return { success: true, data: res.data };
  } catch (error) {
    return { success: false, error: error.response?.data || error.message };
  }
};

export const upsertPayment = async (payload) => {
  try {
    const res = await apiClient.post(PAYMENTS, payload);
    return { success: true, data: res.data };
  } catch (error) {
    return { success: false, error: error.response?.data || error.message };
  }
};

export const listServiceCharges = async () => {
  try {
    const res = await apiClient.get(SERVICES);
    return { success: true, data: res.data };
  } catch (error) {
    return { success: false, error: error.response?.data || error.message };
  }
};

export const createServiceCharge = async (payload) => {
  try {
    const res = await apiClient.post(SERVICES, payload);
    return { success: true, data: res.data };
  } catch (error) {
    return { success: false, error: error.response?.data || error.message };
  }
};

export const listGuestInfo = async () => {
  try {
    const res = await apiClient.get(GUEST_INFO);
    return { success: true, data: res.data };
  } catch (error) {
    return { success: false, error: error.response?.data || error.message };
  }
};

export const upsertGuestInfo = async (payload) => {
  try {
    const res = await apiClient.post(GUEST_INFO, payload);
    return { success: true, data: res.data };
  } catch (error) {
    return { success: false, error: error.response?.data || error.message };
  }
};

export const listGuestClusterInsights = async (bookingIds = []) => {
  try {
    const params = {};
    if (bookingIds.length) {
      params.booking_ids = bookingIds.join(",");
    }
    const res = await apiClient.get(GUEST_CLUSTER_INSIGHTS, { params });
    return { success: true, data: res.data };
  } catch (error) {
    return { success: false, error: error.response?.data || error.message };
  }
};

