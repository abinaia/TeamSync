'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/auth-store';
import apiClient, {
  clearStoredAuth,
  getStoredUser,
  loadStoredTokens,
  setTokens,
} from '@/lib/api-client';

/**
 * useAuth Hook
 * 
 * Provides authentication state and actions.
 * Automatically redirects to login if not authenticated.
 */
export function useAuth() {
  const authStore = useAuthStore();

  useEffect(() => {
    const checkAuth = async () => {
      if (!authStore.isLoading) return;

      const storedUser = getStoredUser();
      const { accessToken, refreshToken } = loadStoredTokens();

      if (accessToken || refreshToken) {
        setTokens(accessToken, refreshToken);

        if (storedUser) {
          authStore.setUser(storedUser);
        }

        try {
          await apiClient.get('/projects');

          if (!authStore.isAuthenticated) {
            authStore.setAuthenticated(true);
          }
        } catch (error) {
          clearStoredAuth();
          authStore.logout();
        }
      } else {
        authStore.logout();
      }

      authStore.setLoading(false);
    };

    checkAuth();
  }, [authStore]);

  return authStore;
}

/**
 * useRequireAuth Hook
 * 
 * Protects pages that require authentication.
 * Automatically redirects to login if not authenticated.
 */
export function useRequireAuth() {
  const router = useRouter();
  const auth = useAuth();

  useEffect(() => {
    if (!auth.isLoading && !auth.isAuthenticated) {
      router.push('/login');
    }
  }, [auth.isLoading, auth.isAuthenticated, router]);

  return auth;
}
