import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000, // Accommodates Render Free cold-start wake-up
  headers: { 'Content-Type': 'application/json' },
});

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

    // Handle Render Free cold-start (502/503 or network timeout)
    if (
      originalRequest &&
      (!error.response || error.response.status === 502 || error.response.status === 503) &&
      (originalRequest._wakeRetry ?? 0) < 2
    ) {
      originalRequest._wakeRetry = (originalRequest._wakeRetry ?? 0) + 1;
      await new Promise((r) => setTimeout(r, 2500 * originalRequest._wakeRetry!));
      return apiClient(originalRequest);
    }

    // Handle 401 token refresh
    if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
      originalRequest._retry = true;
      const refreshToken = localStorage.getItem('dp_refresh_token');
      if (refreshToken) {
        try {
          const res = await axios.post(`${API_BASE_URL}/auth/refresh`, { refreshToken });
          localStorage.setItem('dp_access_token', res.data.accessToken);
          localStorage.setItem('dp_refresh_token', res.data.refreshToken);
          originalRequest.headers.Authorization = `Bearer ${res.data.accessToken}`;
          return apiClient(originalRequest);
        } catch {
          localStorage.removeItem('dp_access_token');
          localStorage.removeItem('dp_refresh_token');
          window.location.href = '/login';
        }
      }
    }

    return Promise.reject(error);
  }
);
