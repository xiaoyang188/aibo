import type { ApiResponse } from '@aibo/shared-types';
import { isApiSuccess } from '@aibo/shared-types';

export interface HttpClientOptions {
  baseURL: string;
  getToken?: () => string | null;
  onUnauthorized?: () => void;
}

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  params?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
}

function buildUrl(base: string, path: string, params?: RequestOptions['params']): string {
  const url = new URL(path.startsWith('http') ? path : `${base.replace(/\/$/, '')}${path}`);
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined) url.searchParams.set(key, String(value));
    }
  }
  return url.toString();
}

/** 奠基期轻量 fetch 封装；web/admin 脚手架后可换 axios */
export function createHttpClient(options: HttpClientOptions) {
  async function request<T>(path: string, init: RequestOptions = {}): Promise<ApiResponse<T>> {
    const { params, body, headers, ...rest } = init;
    const token = options.getToken?.();

    const response = await fetch(buildUrl(options.baseURL, path, params), {
      ...rest,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    const json = (await response.json()) as ApiResponse<T>;

    if (json.code === 40101 || json.code === 40102) {
      options.onUnauthorized?.();
    }

    return json;
  }

  return {
    request,
    get: <T>(path: string, init?: RequestOptions) => request<T>(path, { ...init, method: 'GET' }),
    post: <T>(path: string, body?: unknown, init?: RequestOptions) =>
      request<T>(path, { ...init, method: 'POST', body }),
    isSuccess: isApiSuccess,
  };
}

export type HttpClient = ReturnType<typeof createHttpClient>;
