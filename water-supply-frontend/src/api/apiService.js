import API from "../api";

export const authAPI = {
  login: (data) => API.post("/api/auth/login", data),
  register: (data) => API.post("/api/auth/register", data),
};

export const dashboardAPI = {
  getStats: () => API.get("/api/dashboard"),
};

export const consumerAPI = {
  getAll: () => API.get("/api/consumers"),
  getMe: () => API.get("/api/consumers/me"),
  save: (data) => data.id ? API.put(`/api/consumers/${data.id}`, data) : API.post("/api/consumers", data),
  delete: (id) => API.delete(`/api/consumers/${id}`),
};

export const leakageAPI = {
  getAll: () => API.get("/api/leakages"),
  save: (data) => data.id ? API.put(`/api/leakages/${data.id}`, data) : API.post("/api/leakages", data),
  delete: (id) => API.delete(`/api/leakages/${id}`),
};

export const zoneAPI = {
  getAll: () => API.get("/api/zones"),
  save: (data) => data.id ? API.put(`/api/zones/${data.id}`, data) : API.post("/api/zones", data),
  delete: (id) => API.delete(`/api/zones/${id}`),
};

export const maintenanceAPI = {
  getAll: () => API.get("/api/maintenance"),
  save: (data) => data.id ? API.put(`/api/maintenance/${data.id}`, data) : API.post("/api/maintenance", data),
  delete: (id) => API.delete(`/api/maintenance/${id}`),
};

export const complaintAPI = {
  getAll: () => API.get("/api/complaints"),
  getMe: () => API.get("/api/complaints/me"),
  create: (data) => API.post("/api/complaints", data),
  updateStatus: (id, status) => API.put(`/api/complaints/${id}/status?status=${status}`)
};

export const notificationAPI = {
  getAll: () => API.get("/api/notifications"),
  getUnreadCount: () => API.get("/api/notifications/unread-count"),
  markAsRead: (id) => API.patch(`/api/notifications/${id}/read`),
  markAllRead: () => API.patch("/api/notifications/read-all"),
};