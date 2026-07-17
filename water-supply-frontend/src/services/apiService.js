import axios from "axios";
import authService from "./authService";

const API_BASE_URL = "http://localhost:8080/api";

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use(
  (config) => {
    const token = authService.getToken();
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export const zoneAPI = {
  getAll: () => apiClient.get("/zones"),
  create: (zone) => apiClient.post("/zones", zone),
  update: (id, zone) => apiClient.put(`/zones/${id}`, zone),
  delete: (id) => apiClient.delete(`/zones/${id}`),
};

export const leakageAPI = {
  getAll: () => apiClient.get("/leakages"),
  create: (leakage) => apiClient.post("/leakages", leakage),
  update: (id, leakage) => apiClient.put(`/leakages/${id}`, leakage),
  delete: (id) => apiClient.delete(`/leakages/${id}`),
};

export const consumerAPI = {
  getAll: () => apiClient.get("/consumers"),
  create: (consumer) => apiClient.post("/consumers", consumer),
  update: (id, consumer) => apiClient.put(`/consumers/${id}`, consumer),
  delete: (id) => apiClient.delete(`/consumers/${id}`),
};

export const maintenanceAPI = {
  getAll: () => apiClient.get("/maintenance"),
  create: (maintenance) => apiClient.post("/maintenance", maintenance),
  update: (id, maintenance) => apiClient.put(`/maintenance/${id}`, maintenance),
  delete: (id) => apiClient.delete(`/maintenance/${id}`),
};

export const dashboardAPI = {
  getStats: () => apiClient.get("/dashboard"),
};

export default apiClient;
