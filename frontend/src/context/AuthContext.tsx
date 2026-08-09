'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import type { User } from '@/lib/types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: { email: string; password: string; name: string; phone?: string; role?: 'CLIENT' | 'EXECUTOR' }) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem('naryad_token');
    if (!token) {
      setLoading(false);
      return;
    }
    api.auth
      .me()
      .then(setUser)
      .catch(() => localStorage.removeItem('naryad_token'))
      .finally(() => setLoading(false));
  }, []);

  async function login(email: string, password: string) {
    const { accessToken, user: loggedInUser } = await api.auth.login({ email, password });
    localStorage.setItem('naryad_token', accessToken);
    setUser(loggedInUser);
    routeByRole(loggedInUser.role);
  }

  async function register(data: { email: string; password: string; name: string; phone?: string; role?: 'CLIENT' | 'EXECUTOR' }) {
    const { accessToken, user: registeredUser } = await api.auth.register(data);
    localStorage.setItem('naryad_token', accessToken);
    setUser(registeredUser);
    routeByRole(registeredUser.role);
  }

  function routeByRole(role: User['role']) {
    if (role === 'ADMIN') router.push('/admin');
    else if (role === 'EXECUTOR') router.push('/executor');
    else router.push('/client');
  }

  function logout() {
    localStorage.removeItem('naryad_token');
    setUser(null);
    router.push('/login');
  }

  return <AuthContext.Provider value={{ user, loading, login, register, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth должен использоваться внутри <AuthProvider>');
  return ctx;
}
