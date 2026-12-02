import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5149/api/v1';
const IDEMPOTENT_METHODS = new Set(['get', 'head', 'options']);

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

let refreshPromise: Promise<string> | null = null;

async function refreshAccessTokenSingleFlight(): Promise<string> {
  if (refreshPromise) return refreshPromise;

  const refreshToken = localStorage.getItem('dp_refresh_token');
  if (!refreshToken) {
    return Promise.reject(new Error('No refresh token available.'));
  }

  refreshPromise = axios
    .post<{ accessToken: string; refreshToken: string }>(`${API_BASE_URL}/auth/refresh`, { refreshToken })
    .then((res) => {
      localStorage.setItem('dp_access_token', res.data.accessToken);
      localStorage.setItem('dp_refresh_token', res.data.refreshToken);
      return res.data.accessToken;
    })
    .finally(() => {
      refreshPromise = null;
    });

  return refreshPromise;
}

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = localStorage.getItem('dp_access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean; _wakeRetry?: number };
    const method = (originalRequest?.method ?? 'get').toLowerCase();

    // Retry only idempotent methods on cold-start 502/503 or network timeout
    if (
      originalRequest &&
      IDEMPOTENT_METHODS.has(method) &&
      (!error.response || error.response.status === 502 || error.response.status === 503) &&
      (originalRequest._wakeRetry ?? 0) < 2
    ) {
      originalRequest._wakeRetry = (originalRequest._wakeRetry ?? 0) + 1;
      await new Promise((r) => setTimeout(r, 2500 * originalRequest._wakeRetry!));
      return apiClient(originalRequest);
    }

    // Single-flight 401 refresh
    if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        const newAccessToken = await refreshAccessTokenSingleFlight();
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return apiClient(originalRequest);
      } catch {
        localStorage.removeItem('dp_access_token');
        localStorage.removeItem('dp_refresh_token');
        localStorage.removeItem('dp_user');
        window.location.href = '/login';
      }
    }

    return Promise.reject(error);
  }
);
