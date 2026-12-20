import api from "./api";

export async function getSavingGoals() {
  const response = await api.get("/saving-goals");
  return response.data?.goals || [];
}

export async function createSavingGoal(data) {
  const response = await api.post("/saving-goals", data);
  return response.data?.goal;
}

export async function updateSavingGoal(id, data) {
  const response = await api.put(`/saving-goals/${id}`, data);
  return response.data?.goal;
}

export async function addSavingContribution(id, data) {
  const response = await api.post(`/saving-goals/${id}/contributions`, data);
  return response.data;
}

export async function deleteSavingGoal(id) {
  const response = await api.delete(`/saving-goals/${id}`);
  return response.data;
}
