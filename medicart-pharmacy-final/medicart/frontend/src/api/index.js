/**
 * Axios API Instance
 * Central config for all API calls.
 * Automatically attaches JWT token from localStorage.
 */

import axios from "axios";

const API = axios.create({
  baseURL: process.env.REACT_APP_API_URL || "http://localhost:5000/api",
  timeout: 10000,
});

// Attach admin JWT token to every request if available
API.interceptors.request.use((config) => {
  const token = localStorage.getItem("adminToken");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Global response error handling
API.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem("adminToken");
      window.location.href = "/admin";
    }
    return Promise.reject(err);
  }
);

// ─── Medicine API ─────────────────────────────
export const medicineAPI = {
  getAll:  (params) => API.get("/medicines", { params }),
  getOne:  (id)     => API.get(`/medicines/${id}`),
  create:  (data)   => API.post("/medicines", data),          // data = FormData
  update:  (id, data) => API.put(`/medicines/${id}`, data),   // data = FormData
  delete:  (id)     => API.delete(`/medicines/${id}`),
  adminAll: ()      => API.get("/medicines/admin/all"),
};

// ─── Order API ────────────────────────────────
export const orderAPI = {
  place:      (data)   => API.post("/orders", data),
  getAll:     (params) => API.get("/orders", { params }),
  getOne:     (id)     => API.get(`/orders/${id}`),
  updateStatus:(id, data) => API.patch(`/orders/${id}/status`, data),
  getStats:   ()       => API.get("/orders/stats/summary"),
};

// ─── Admin API ────────────────────────────────
export const adminAPI = {
  login:          (data) => API.post("/admin/login", data),
  profile:        ()     => API.get("/admin/profile"),
  changePassword: (data) => API.put("/admin/change-password", data),
};

export default API;
