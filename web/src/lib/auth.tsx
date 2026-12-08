import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api, setToken, getToken } from './api';
import type { User } from './types';

interface AuthState {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (email: string, password: string, name: string) => Promise<User>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthState>(null as unknown as AuthState);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const queryClient = useQueryClient();

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!getToken()) {
        setLoading(false);
        return;
      }
      try {
        const res = await api.get<{ user: User }>('/auth/me');
        if (alive) setUser(res.user);
      } catch {
        setToken(null);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const value = useMemo<AuthState>(
    () => ({
      user,
      loading,
      async login(email, password) {
        const res = await api.post<{ user: User; token: string }>('/auth/login', { email, password });
        setToken(res.token);
        setUser(res.user);
        return res.user;
      },
      async register(email, password, name) {
        const res = await api.post<{ user: User; token: string }>('/auth/register', { email, password, name });
        setToken(res.token);
        setUser(res.user);
        return res.user;
      },
      async logout() {
        // Cancel in-flight requests first so none of them fire with a revoked token.
        await queryClient.cancelQueries();
        try {
          await api.post('/auth/logout');
        } catch {
          /* ignore */
        }
        queryClient.clear();
        setToken(null);
        setUser(null);
      },
      async refresh() {
        const res = await api.get<{ user: User }>('/auth/me');
        setUser(res.user);
      },
    }),
    [user, loading, queryClient]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
