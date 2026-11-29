// Axios API Client with JWT Bearer Token Injection & Refresh Rotation
import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform, NativeModules } from 'react-native';
import Constants from 'expo-constants';

const STORAGE_KEYS = {
  ACCESS_TOKEN: '@dhillon_access_token',
  REFRESH_TOKEN: '@dhillon_refresh_token',
  DEVICE_ID: '@dhillon_device_id',
  BASE_URL: '@dhillon_api_base_url',
  DEMO_MODE: '@dhillon_demo_mode',
};

// Intelligently compute default backend URL (pointing to Docker API via port 8085 proxy)
export function resolveDefaultBaseUrl(): string {
  // 1. Web browser: connect to the same host on port 8085
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location?.hostname) {
    const host = window.location.hostname || 'localhost';
    return `http://${host}:8085`;
  }

  // 2. React Native DEV on physical device / Expo Go: extract Metro host LAN IP from expo-constants
  try {
    const hostUri =
      Constants.expoConfig?.hostUri ||
      (Constants as any)?.expoGoConfig?.debuggerHost ||
      (Constants as any)?.manifest2?.extra?.expoClient?.hostUri ||
      (Constants as any)?.manifest2?.extra?.expoGo?.debuggerHost ||
      (Constants as any)?.manifest?.debuggerHost;

    if (hostUri) {
      const ip = hostUri.split(':')[0];
      // Do not use WSL / Hyper-V internal virtual switch IPs (typically 172.16.x.x - 172.31.x.x)
      if (ip && ip !== 'localhost' && ip !== '127.0.0.1' && !ip.startsWith('172.')) {
        return `http://${ip}:8085`;
      }
    }

    const linkingUri = Constants.linkingUri || (Constants as any)?.experienceUrl;
    if (linkingUri) {
      const match = linkingUri.match(/:\/\/([^:/]+)/);
      const ip = match?.[1];
      if (ip && ip !== 'localhost' && ip !== '127.0.0.1' && !ip.startsWith('172.')) {
        return `http://${ip}:8085`;
      }
    }

    const scriptURL = (NativeModules as any)?.SourceCode?.scriptURL;
    if (scriptURL) {
      const parts = scriptURL.split('://')[1]?.split('/')[0]?.split(':');
      const ip = parts?.[0];
      if (ip && ip !== 'localhost' && ip !== '127.0.0.1' && !ip.startsWith('172.')) {
        return `http://${ip}:8085`;
      }
    }
  } catch {}

  // 3. Fallback to developer PC Wi-Fi LAN IP (port 8085 proxy allowed by Windows Firewall)
  return 'http://192.168.1.11:8085';
}

export const DEFAULT_BASE_URL = resolveDefaultBaseUrl();

// Helper: Convert relative backend static paths (e.g. /uploads/menu/xyz.jpg) to full fetchable URLs
export function resolveImageUrl(url?: string | null): string | undefined {
  if (!url) return undefined;
  if (
    url.startsWith('http://') ||
    url.startsWith('https://') ||
    url.startsWith('data:') ||
    url.startsWith('blob:') ||
    url.startsWith('file:')
  ) {
    return url;
  }
  const base = apiClient.defaults.baseURL || DEFAULT_BASE_URL;
  return `${base}${url.startsWith('/') ? '' : '/'}${url}`;
}

export const apiClient = axios.create({
  baseURL: DEFAULT_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 5000,
});

// Helper: Get or create persistent unique device id
export async function getDeviceId(): Promise<string> {
  let deviceId = await AsyncStorage.getItem(STORAGE_KEYS.DEVICE_ID);
  if (!deviceId) {
    deviceId = `dev_${Platform.OS}_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    await AsyncStorage.setItem(STORAGE_KEYS.DEVICE_ID, deviceId);
  }
  return deviceId;
}

export async function getStoredTokens() {
  const [accessToken, refreshToken] = await Promise.all([
    AsyncStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN),
    AsyncStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN),
  ]);
  return { accessToken, refreshToken };
}

export async function saveTokens(accessToken: string, refreshToken: string) {
  await Promise.all([
    AsyncStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, accessToken),
    AsyncStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, refreshToken),
  ]);
}

export async function clearTokens() {
  await Promise.all([
    AsyncStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN),
    AsyncStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN),
  ]);
}

export async function getBaseUrl(): Promise<string> {
  const custom = await AsyncStorage.getItem(STORAGE_KEYS.BASE_URL);
  if (custom) {
    let updated = custom;
    if (updated.includes(':5088')) {
      updated = updated.replace(':5088', ':8085');
    }
    if (updated.includes(':8080')) {
      updated = updated.replace(':8080', ':8085');
    }
    if (updated.includes('192.168.1.8')) {
      updated = updated.replace('192.168.1.8', '192.168.1.11');
    }
    if (updated.includes('172.')) {
      updated = 'http://192.168.1.11:8085';
    }
    if (updated !== custom) {
      await AsyncStorage.setItem(STORAGE_KEYS.BASE_URL, updated);
      apiClient.defaults.baseURL = updated;
      return updated;
    }
    return custom;
  }
  return resolveDefaultBaseUrl();
}

export async function setBaseUrl(url: string) {
  await AsyncStorage.setItem(STORAGE_KEYS.BASE_URL, url);
  apiClient.defaults.baseURL = url;
}

export async function getDemoMode(): Promise<boolean> {
  const val = await AsyncStorage.getItem(STORAGE_KEYS.DEMO_MODE);
  // Default to false so the app binds to live dynamic backend data out of the box!
  return val === 'true';
}

export async function setDemoMode(enabled: boolean) {
  await AsyncStorage.setItem(STORAGE_KEYS.DEMO_MODE, enabled ? 'true' : 'false');
}

// Request Interceptor: Attach JWT Token & Current Base URL
apiClient.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  const currentUrl = await getBaseUrl();
  config.baseURL = currentUrl;

  const { accessToken } = await getStoredTokens();
  if (accessToken && config.headers) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  console.log(`[API Request] ${config.method?.toUpperCase() || 'GET'} ${config.baseURL}${config.url || ''}`);
  return config;
});

// Response Interceptor: Handle Token Refresh on 401
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value?: unknown) => void;
  reject: (reason?: unknown) => void;
}> = [];

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach(prom => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

apiClient.interceptors.response.use(
  response => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then(token => {
            if (originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${token}`;
            }
            return apiClient(originalRequest);
          })
          .catch(err => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      const { refreshToken } = await getStoredTokens();
      const deviceId = await getDeviceId();

      if (!refreshToken) {
        isRefreshing = false;
        return Promise.reject(error);
      }

      try {
        const refreshResponse = await axios.post(`${originalRequest.baseURL || DEFAULT_BASE_URL}/v1/auth/refresh`, {
          refreshToken,
          deviceId,
        });

        const newAccessToken = refreshResponse.data.accessToken;
        const newRefreshToken = refreshResponse.data.refreshToken;

        await saveTokens(newAccessToken, newRefreshToken);

        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        }
        processQueue(null, newAccessToken);
        return apiClient(originalRequest);
      } catch (refreshErr) {
        processQueue(refreshErr, null);
        await clearTokens();
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }

    console.warn(`[API Network Failure] ${error.message} - Target: ${originalRequest?.baseURL || ''}${originalRequest?.url || ''}`);
    return Promise.reject(error);
  }
);

