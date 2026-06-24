import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
const ACCESS_TOKEN_KEY = 'teamsync_access_token';
const REFRESH_TOKEN_KEY = 'teamsync_refresh_token';
const USER_STORAGE_KEY = 'teamsync_user';

let accessToken: string | null = null;
let refreshToken: string | null = null;

const isBrowser = typeof window !== 'undefined';

function readStorage(key: string) {
  return isBrowser ? window.localStorage.getItem(key) : null;
}

function writeStorage(key: string, value: string) {
  if (!isBrowser) return;
  window.localStorage.setItem(key, value);
}

function removeStorage(key: string) {
  if (!isBrowser) return;
  window.localStorage.removeItem(key);
}

export function loadStoredTokens() {
  return {
    accessToken: readStorage(ACCESS_TOKEN_KEY),
    refreshToken: readStorage(REFRESH_TOKEN_KEY),
  };
}

export function getStoredUser() {
  if (!isBrowser) return null;
  const storedUser = readStorage(USER_STORAGE_KEY);
  return storedUser ? JSON.parse(storedUser) : null;
}

export function persistUser(user: any | null) {
  if (!isBrowser) return;
  if (user) {
    writeStorage(USER_STORAGE_KEY, JSON.stringify(user));
  } else {
    removeStorage(USER_STORAGE_KEY);
  }
}

export function clearStoredAuth() {
  accessToken = null;
  refreshToken = null;
  if (!isBrowser) return;
  removeStorage(ACCESS_TOKEN_KEY);
  removeStorage(REFRESH_TOKEN_KEY);
  removeStorage(USER_STORAGE_KEY);
}

export function setTokens(access: string | null, refresh: string | null) {
  accessToken = access;
  refreshToken = refresh;

  if (access) {
    writeStorage(ACCESS_TOKEN_KEY, access);
  } else {
    removeStorage(ACCESS_TOKEN_KEY);
  }

  if (refresh) {
    writeStorage(REFRESH_TOKEN_KEY, refresh);
  } else {
    removeStorage(REFRESH_TOKEN_KEY);
  }
}

if (isBrowser) {
  const stored = loadStoredTokens();
  accessToken = stored.accessToken;
  refreshToken = stored.refreshToken;
}

const apiClient = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry && refreshToken) {
      originalRequest._retry = true;

      try {
        const response = await apiClient.post('/auth/refresh', { refreshToken });
        const newAccessToken = response.data.accessToken;

        setTokens(newAccessToken, refreshToken);
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return apiClient(originalRequest);
      } catch (refreshError) {
        setTokens(null, null);
        if (typeof window !== 'undefined') {
          window.location.href = '/login';
        }
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  },
);

export default apiClient;
