import axios from "axios";
import type {
  Employee,
  Policy,
  CreateEmployeeData,
  UpdateEmployeeData,
  CreateEmployeeResponse,
  CreatePolicyData,
  UpdatePolicyData,
  CreatePolicyResponse,
  CountResponse,
} from "../types";

// Base URL for the API. Defaults to same-origin "/api" (e.g. when the
// backend serves the built frontend). Override with VITE_API_URL for
// split frontend/backend deployments.
const API_BASE_URL: string = import.meta.env.VITE_API_URL ?? "/api";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Employee API
export const employeeApi = {
  getAll: () => api.get<Employee[]>("/employees"),
  getCount: () => api.get<CountResponse>("/employees/count"),
  create: (data: CreateEmployeeData) =>
    api.post<CreateEmployeeResponse>("/employees", data),
  update: (id: string, data: UpdateEmployeeData) =>
    api.put(`/employees/${id}`, data),
  delete: (id: string) => api.delete(`/employees/${id}`),
};

// Policy API
export const policyApi = {
  getAll: () => api.get<Policy[]>("/policies"),
  getCount: () => api.get<CountResponse>("/policies/count"),
  create: (data: CreatePolicyData) =>
    api.post<CreatePolicyResponse>("/policies", data),
  update: (id: string, data: UpdatePolicyData) =>
    api.patch(`/policies/${id}`, data),
  delete: (id: string) => api.delete(`/policies/${id}`),
};

export default api;
