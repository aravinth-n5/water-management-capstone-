import axios from "axios";
import authService from "./services/authService";

const API = axios.create({
  baseURL: "http://localhost:8080"
});

API.interceptors.request.use((req) => {
  const token = authService.getToken();
  if (token) {
    req.headers.Authorization = `Bearer ${token}`;
  }
  return req;
});

API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && (error.response.status === 401 || error.response.status === 403)) {
      console.warn("Unauthorized/Forbidden - Check roles/token");
    }
    return Promise.reject(error);
  }
);

export default API;