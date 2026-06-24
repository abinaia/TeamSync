import { create } from 'zustand';
import { clearStoredAuth, persistUser, setTokens } from '@/lib/api-client';

export interface User {
  id: string;
  email: string;
  name: string;
  role: 'ADMIN' | 'MANAGER' | 'MEMBER';
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  setUser: (user: User | null) => void;
  setAuthenticated: (value: boolean) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  logout: () => void;
}

/**
 * Auth Store using Zustand
 * 
 * ARCHITECTURE DECISION: Zustand for Simple State Management
 * 
 * Why Zustand over:
 * - Redux: Overkill for auth state, too much boilerplate
 * - Context: Works, but requires re-render of entire tree
 * - Recoil: Too heavy for this use case
 * 
 * Zustand provides:
 * - Minimal boilerplate
 * - Automatic subscription only to changed fields
 * - Middleware support for persistence
 * - Better TypeScript support than Context
 */
export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,
  error: null,
  setUser: (user) => {
    persistUser(user);

    set({
      user,
      isAuthenticated: !!user,
      isLoading: false,
    });
  },
  setAuthenticated: (value) => set({ isAuthenticated: value }),
  setLoading: (loading) => set({ isLoading: loading }),
  setError: (error) => set({ error }),
  logout: () => {
    setTokens(null, null);
    clearStoredAuth();

    set({
      user: null,
      isAuthenticated: false,
      error: null,
    });
  },
}));
