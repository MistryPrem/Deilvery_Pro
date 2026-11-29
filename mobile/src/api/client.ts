import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import * as Keychain from 'react-native-keychain';

// Android emulator uses 10.0.2.2 to reach host localhost; override for production Render URL
// export const API_BASE_URL = 'http://10.0.2.2:5149/api/v1';
export const API_BASE_URL = 'http://localhost:5149/api/v1';

const TOKEN_SERVICE = 'deliverypro_tokens';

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
    if (
      original &&
      (!error.response || error.response.status === 502 || error.response.status === 503) &&
      (original._wakeRetry ?? 0) < 2
    ) {
      original._wakeRetry = (original._wakeRetry ?? 0) + 1;
      await new Promise<void>((r) => setTimeout(() => r(), 2500 * original._wakeRetry!));
      return mobileApi(original);
    }
    return Promise.reject(error);
  }
);
