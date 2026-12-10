import { fetch as expoFetch } from 'expo/fetch';

import type { ApiErrorBody } from '@/models/auth';

export class ApiError extends Error {
  status: number;
  body: ApiErrorBody | null;

  constructor(status: number, body: ApiErrorBody | null, fallbackMessage?: string) {
    super(
      (body && typeof body.message === 'string' && body.message) ||
        fallbackMessage ||
        `Request failed (${status})`,
    );
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }

  get isNetworkError() {
    return this.status === 0;
  }
}

export function getBaseUrl() {
  const url = process.env.EXPO_PUBLIC_API_URL;
  if (!url) {
    throw new ApiError(0, null, 'Chưa cấu hình EXPO_PUBLIC_API_URL.');
  }
  return url.replace(/\/+$/, '');
}

let authToken: string | null = null;
let onUnauthorized: (() => void) | null = null;

export function setAuthToken(token: string | null) {
  authToken = token;
}

export function getAuthToken() {
  return authToken;
}

export function setOnUnauthorized(handler: (() => void) | null) {
  onUnauthorized = handler;
}

type RequestOptions = {
  method?: string;
  body?: unknown;
  auth?: boolean;
};

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, auth = true } = options;
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  const multipart = body instanceof FormData;
  if (body !== undefined && !multipart) headers['Content-Type'] = 'application/json';
  if (auth && authToken) headers.Authorization = `Bearer ${authToken}`;

  let res: Response;
  try {
    const send = multipart ? expoFetch : fetch;
    res = await send(`${getBaseUrl()}${path.startsWith('/') ? path : `/${path}`}`, {
      method,
      headers,
      body: multipart ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, null, multipart
      ? 'Không gửi được ảnh. Vui lòng thử tải lại.'
      : 'Không thể kết nối máy chủ. Vui lòng kiểm tra mạng hoặc địa chỉ API.');
  }

  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (res.status === 401 && auth && onUnauthorized) {
    onUnauthorized();
  }

  if (!res.ok) {
    throw new ApiError(
      res.status,
      data && typeof data === 'object' ? (data as ApiErrorBody) : null,
    );
  }

  return data as T;
}
