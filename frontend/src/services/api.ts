import axios from 'axios';
import { ApiResponse, CategoriaProfissional, User, UserRole } from '../types';

export const STORAGE_TOKEN_KEY = '@NotusLab:token';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || (import.meta.env.DEV ? '/api/v1' : 'http://localhost:3333/api/v1'),
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(STORAGE_TOKEN_KEY);
  const tenant = localStorage.getItem('@NotusLab:tenant') || localStorage.getItem('notuslab_tenant');

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (tenant) {
    config.headers['X-Tenant-Slug'] = tenant.toLowerCase();
  }
  return config;
});

export interface IdentifyStaffResponse {
  found: boolean;
  username?: string;
  nome?: string;
  cargo?: string;
  setor?: UserRole;
  requerCategoria?: boolean;
  tenant?: string;
}

export interface LoginStaffPayload {
  tenant: string;
  username: string;
  password: string;
  setor?: UserRole;
  categoria?: CategoriaProfissional | null;
}

export interface LoginStaffResponse {
  token: string;
  destino: string;
  user: User;
}

export async function identifyStaffApi(tenant: string, username: string): Promise<IdentifyStaffResponse> {
  const response = await api.post<ApiResponse<IdentifyStaffResponse>>('/auth/identify', {
    tenant,
    username,
  });
  return response.data.data;
}

export async function loginStaffApi(payload: LoginStaffPayload): Promise<LoginStaffResponse> {
  const response = await api.post<ApiResponse<LoginStaffResponse>>('/auth/login', payload);
  return response.data.data;
}

export async function getMeApi(): Promise<User> {
  const response = await api.get<ApiResponse<User>>('/auth/me');
  return response.data.data;
}

export default api;
