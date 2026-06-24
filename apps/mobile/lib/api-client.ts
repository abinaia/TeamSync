import axios from 'axios';
import Constants from 'expo-constants';
import { tokenStorage } from './token-storage';

const hostIp = Constants.manifest?.debuggerHost?.split(':')[0] || 'localhost';
const API_URL =
  process.env.EXPO_PUBLIC_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  `http://${hostIp}:3001`;

/**
 * Mobile API Client
 * 
 * Similar to web client, but:
 * - Tokens stored in SecureStore instead of cookies
 * - Includes retry logic for intermittent connectivity
 * - Timeout configured for mobile networks
 */
const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 30000, // 30 seconds (mobile networks are slower)
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add token
apiClient.interceptors.request.use(
  async (config) => {
    const token = await tokenStorage.getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for token refresh
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      const refreshToken = await tokenStorage.getRefreshToken();
      if (!refreshToken) {
        return Promise.reject(error);
      }

      try {

        const response = await axios.post(`${API_URL}/auth/refresh`, {
          refreshToken,
        });

        const { accessToken } = response.data;
        await tokenStorage.setTokens(accessToken, refreshToken);

        // Retry original request
        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return apiClient(originalRequest);
      } catch (refreshError) {
        // Clear tokens and logout
        await tokenStorage.clearTokens();
        throw refreshError;
      }
    }

    return Promise.reject(error);
  }
);

export default apiClient;
