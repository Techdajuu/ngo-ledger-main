import axios from "axios";
import { useAuthStore } from "@/store/authStore";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:3000/api",
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      useAuthStore.getState().logout();
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  login: (credentials: any) => api.post("/auth/login", credentials).then((r) => r.data),
  register: (data: any) => api.post("/auth/register", data).then((r) => r.data),
  forgotPassword: (email: string) => api.post("/auth/forgot-password", { email }).then((r) => r.data),
};

export const projectsApi = {
  getAll: () => api.get("/projects").then((r) => r.data),
  getById: (id: string) => api.get(`/projects/${id}`).then((r) => r.data),
  create: (data: any) => api.post("/projects", data).then((r) => r.data),
  update: (id: string, data: any) => api.put(`/projects/${id}`, data).then((r) => r.data),
  delete: (id: string) => api.delete(`/projects/${id}`).then((r) => r.data),
  getSubProjects: (id: string) => api.get(`/projects/${id}/subprojects`).then((r) => r.data),
};

export const subProjectsApi = {
  getAll: () => api.get("/subprojects").then((r) => r.data),
  create: (data: any) => api.post("/subprojects", data).then((r) => r.data),
  update: (id: string, data: any) => api.put(`/subprojects/${id}`, data).then((r) => r.data),
  delete: (id: string) => api.delete(`/subprojects/${id}`).then((r) => r.data),
};

export const donorsApi = {
  getAll: () => api.get("/donors").then((r) => r.data),
  create: (data: any) => api.post("/donors", data).then((r) => r.data),
  update: (id: string, data: any) => api.put(`/donors/${id}`, data).then((r) => r.data),
  delete: (id: string) => api.delete(`/donors/${id}`).then((r) => r.data),
};

export const fundingApi = {
  getAll: () => api.get("/funding").then((r) => r.data),
  create: (data: any) => api.post("/funding", data).then((r) => r.data),
  update: (id: string, data: any) => api.put(`/funding/${id}`, data).then((r) => r.data),
  delete: (id: string) => api.delete(`/funding/${id}`).then((r) => r.data),
};

export const expensesApi = {
  getAll: () => api.get("/expenses").then((r) => r.data),
  create: (data: any) => api.post("/expenses", data).then((r) => r.data),
  delete: (id: string) => api.delete(`/expenses/${id}`).then((r) => r.data),
};

export const reportsApi = {
  getTrialBalance: () => api.get("/reports/trial-balance").then((r) => r.data),
  getBalanceSheet: () => api.get("/reports/balance-sheet").then((r) => r.data),
  getIncomeExpenditure: () => api.get("/reports/income-expenditure").then((r) => r.data),
  getProjectWise: () => api.get("/reports/project-wise").then((r) => r.data),
  getDonorWise: () => api.get("/reports/donor-wise").then((r) => r.data),
};

export const dashboardApi = {
  getSummary: () => api.get("/dashboard/summary").then((r) => r.data),
  getRecentTransactions: () => api.get("/dashboard/recent-transactions").then((r) => r.data),
  getChartData: () => api.get("/dashboard/charts").then((r) => r.data),
};

export default api;
