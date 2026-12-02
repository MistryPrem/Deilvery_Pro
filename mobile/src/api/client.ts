import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import * as Keychain from 'react-native-keychain';
import type { UserDto } from '../types';
import { API_BASE_URL } from '../config/env';

export { API_BASE_URL };

const TOKEN_SERVICE = 'deliverypro_tokens';
const IDEMPOTENT_METHODS = new Set(['get', 'head', 'options']);

let onSessionExpiredCallback: (() => void) | null = null;
let refreshPromise: Promise<string> | null = null;

export function setOnSessionExpired(cb: () => void): void {
  onSessionExpiredCallback = cb;
}

export async function saveTokens(accessToken: string, refreshToken: string): Promise<void> {
  await Keychain.setGenericPassword('tokens', JSON.stringify({ accessToken, refreshToken }), {
    service: TOKEN_SERVICE,
  });
}

export async function getTokens(): Promise<{ accessToken: string; refreshToken: string } | null> {
  const creds = await Keychain.getGenericPassword({ service: TOKEN_SERVICE });
  if (!creds) return null;
  return JSON.parse(creds.password) as { accessToken: string; refreshToken: string };
}

export async function clearTokens(): Promise<void> {
  await Keychain.resetGenericPassword({ service: TOKEN_SERVICE });
}

async function refreshAccessTokenSingleFlight(): Promise<string> {
  if (refreshPromise) return refreshPromise;

  const tokens = await getTokens();
  if (!tokens?.refreshToken) {
    return Promise.reject(new Error('No refresh token available.'));
  }

  refreshPromise = axios
    .post<{ accessToken: string; refreshToken: string }>(`${API_BASE_URL}/auth/refresh`, {
      refreshToken: tokens.refreshToken,
    })
    .then(async (res) => {
      await saveTokens(res.data.accessToken, res.data.refreshToken);
      return res.data.accessToken;
    })
    .finally(() => {
      refreshPromise = null;
    });

  return refreshPromise;
}

export const mobileApi = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

mobileApi.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  const tokens = await getTokens();
  if (tokens?.accessToken) {
    config.headers.Authorization = `Bearer ${tokens.accessToken}`;
  }
  return config;
});

mobileApi.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as InternalAxiosRequestConfig & { _retry?: boolean; _wakeRetry?: number };
    const method = (original?.method ?? 'get').toLowerCase();

    if (
      original &&
      IDEMPOTENT_METHODS.has(method) &&
      (!error.response || error.response.status === 502 || error.response.status === 503) &&
      (original._wakeRetry ?? 0) < 2
    ) {
      original._wakeRetry = (original._wakeRetry ?? 0) + 1;
      await new Promise<void>((r) => setTimeout(() => r(), 2500 * original._wakeRetry!));
      return mobileApi(original);
    }

    if (error.response?.status === 401 && original && !original._retry) {
      original._retry = true;
      try {
        const newAccessToken = await refreshAccessTokenSingleFlight();
        original.headers.Authorization = `Bearer ${newAccessToken}`;
        return mobileApi(original);
      } catch {
        await clearTokens();
        onSessionExpiredCallback?.();
      }
    }

    return Promise.reject(error);
  }
);

export async function restoreSession(): Promise<UserDto | null> {
  const tokens = await getTokens();
  if (!tokens?.accessToken) return null;
  try {
    const { data } = await mobileApi.get<UserDto>('/auth/me');
    if (!data.roles.includes('DeliveryDriver')) {
      await clearTokens();
      return null;
    }
    return data;
  } catch {
    await clearTokens();
    return null;
  }
}

export async function logoutFromServer(): Promise<void> {
  const tokens = await getTokens();
  try {
    if (tokens?.accessToken) {
      await mobileApi.post('/auth/logout', { refreshToken: tokens.refreshToken });
    }
  } catch {
    // Proceed with local clear even if offline
  } finally {
    await clearTokens();
  }
}
