import apiClient from "./client";

const BASE = "/user-profiles/";

export const listUsers = async () => {
  try {
    const results = [];
    let url = BASE;

    while (url) {
      const res = await apiClient.get(url);
      const data = res.data;

      if (Array.isArray(data)) {
        return { success: true, data };
      }

      if (data?.results) {
        results.push(...data.results);
        url = data.next;
        continue;
      }

      return { success: true, data };
    }

    return { success: true, data: results };
  } catch (error) {
    return { success: false, error: error.response?.data || error.message };
  }
};

export const updateUserProfile = async (id, payload) => {
  try {
    const res = await apiClient.patch(`${BASE}${id}/`, payload);
    return { success: true, data: res.data };
  } catch (error) {
    return { success: false, error: error.response?.data || error.message };
  }
};

export const createUserProfile = async (payload) => {
  try {
    const res = await apiClient.post(BASE, payload);
    return { success: true, data: res.data };
  } catch (error) {
    return { success: false, error: error.response?.data || error.message };
  }
};

export const deleteUserProfile = async (id) => {
  try {
    const res = await apiClient.delete(`${BASE}${id}/`);
    return { success: true, data: res.data };
  } catch (error) {
    return { success: false, error: error.response?.data || error.message };
  }
};

