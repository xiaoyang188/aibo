import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import type { ApiResponse } from '@aibo/shared-types';
import { isApiSuccess } from '@aibo/shared-types';
import { clearAuthStorage, getAccessToken } from '@/stores/auth';

export class ApiError extends Error {
  code: number;
  requestId?: string;

  constructor(code: number, message: string, requestId?: string) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.requestId = requestId;
  }
}

const http = axios.create({
  baseURL: '/api',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

http.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

http.interceptors.response.use(
  (response) => {
    const payload = response.data as ApiResponse<unknown>;

    if (payload.code === 40101 || payload.code === 40102) {
      clearAuthStorage();
      if (!window.location.pathname.startsWith('/login')) {
        window.location.href = '/login';
      }
    }

    if (!isApiSuccess(payload)) {
      throw new ApiError(payload.code, payload.msg, payload.requestId);
    }

    return payload;
  },
  (error: AxiosError<ApiResponse<unknown>>) => {
    const payload = error.response?.data;
    if (payload?.msg) {
      throw new ApiError(payload.code, payload.msg, payload.requestId);
    }
    throw new ApiError(-1, error.message || '网络请求失败');
  },
);

export async function apiGet<T>(url: string): Promise<T> {
  const res = await http.get<ApiResponse<T>>(url);
  return res.data;
}

export async function apiPost<T>(url: string, body?: unknown): Promise<T> {
  const res = await http.post<ApiResponse<T>>(url, body);
  return res.data;
}

export default http;
