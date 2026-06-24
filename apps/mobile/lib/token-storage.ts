import * as SecureStore from 'expo-secure-store';

/**
 * Secure Token Storage
 * 
 * ARCHITECTURE DECISION: SecureStore instead of AsyncStorage
 * 
 * SecureStore (platform Keychain/Keystore):
 * - iOS: Keychain
 * - Android: Keystore
 * - Benefits: Encrypted at OS level, survives app reinstall
 * - Cons: Slightly slower, persists across uninstall (could be feature)
 * 
 * AsyncStorage (local, unencrypted):
 * - Pros: Faster, no encryption overhead
 * - Cons: Vulnerable to physical device access
 * 
 * We chose SecureStore for mobile security best practices.
 */

const TOKEN_KEY = 'teamsync_access_token';
const REFRESH_TOKEN_KEY = 'teamsync_refresh_token';
const USER_KEY = 'teamsync_user';

export interface StoredUser {
  id: string;
  email: string;
  name: string;
  role: 'ADMIN' | 'MANAGER' | 'MEMBER';
}

export const tokenStorage = {
  async getAccessToken(): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(TOKEN_KEY);
    } catch (error) {
      console.error('Failed to get access token:', error);
      return null;
    }
  },

  async getRefreshToken(): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
    } catch (error) {
      console.error('Failed to get refresh token:', error);
      return null;
    }
  },

  async getStoredUser(): Promise<StoredUser | null> {
    try {
      const raw = await SecureStore.getItemAsync(USER_KEY);
      return raw ? (JSON.parse(raw) as StoredUser) : null;
    } catch (error) {
      console.error('Failed to get stored user:', error);
      return null;
    }
  },

  async setTokens(accessToken: string, refreshToken: string): Promise<void> {
    try {
      await Promise.all([
        SecureStore.setItemAsync(TOKEN_KEY, accessToken),
        SecureStore.setItemAsync(REFRESH_TOKEN_KEY, refreshToken),
      ]);
    } catch (error) {
      console.error('Failed to set tokens:', error);
      throw error;
    }
  },

  async setStoredUser(user: StoredUser): Promise<void> {
    try {
      await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user));
    } catch (error) {
      console.error('Failed to store user:', error);
      throw error;
    }
  },

  async clearTokens(): Promise<void> {
    try {
      await Promise.all([
        SecureStore.deleteItemAsync(TOKEN_KEY),
        SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
      ]);
    } catch (error) {
      console.error('Failed to clear tokens:', error);
      throw error;
    }
  },

  async clearStoredUser(): Promise<void> {
    try {
      await SecureStore.deleteItemAsync(USER_KEY);
    } catch (error) {
      console.error('Failed to clear stored user:', error);
      throw error;
    }
  },

  async clearAll(): Promise<void> {
    await Promise.all([this.clearTokens(), this.clearStoredUser()]);
  },
};
