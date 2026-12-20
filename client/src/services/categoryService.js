import api from "./api";

const BASE_URL = "/categories";

export const getCategories = async () => {
  const { data } = await api.get(BASE_URL);
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.categories)) return data.categories;
  return [];
};

export const createCategory = async (payload) => {
  const { data } = await api.post(BASE_URL, payload);
  return data?.category || data;
};

export const updateCategory = async (id, payload) => {
  const { data } = await api.put(`${BASE_URL}/${encodeURIComponent(id)}`, payload);
  return data?.category || data;
};

export const deleteCategory = async (id) => {
  const { data } = await api.delete(`${BASE_URL}/${encodeURIComponent(id)}`);
  return data;
};
