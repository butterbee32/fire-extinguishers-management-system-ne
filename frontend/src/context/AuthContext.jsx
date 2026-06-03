/** FEMS - Authentication state, login/logout, and token persistence */

import { createContext, useContext, useEffect, useState } from 'react';
import { authApi, userApi } from '../api/client';

const AuthContext = createContext(null);
const STORAGE_KEY = 'fems_auth';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [refreshToken, setRefreshToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setUser(parsed.user);
        setToken(parsed.accessToken);
        setRefreshToken(parsed.refreshToken);
      } catch {
        localStorage.removeItem(STORAGE_KEY);
      }
    }
    setLoading(false);
  }, []);

  const persist = (data) => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        user: data.user,
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
      })
    );
    setUser(data.user);
    setToken(data.accessToken);
    setRefreshToken(data.refreshToken);
  };

  const login = async (email, password) => {
    const data = await authApi.login({ email, password });
    persist(data);
    return data;
  };

  const register = async (form) => {
    return userApi.register({
      firstName: form.firstName,
      lastName: form.lastName,
      email: form.email,
      password: form.password,
    });
  };

  const logout = async () => {
    try {
      if (refreshToken) await authApi.logout(refreshToken);
    } catch {
      /* ignore */
    }
    localStorage.removeItem(STORAGE_KEY);
    setUser(null);
    setToken(null);
    setRefreshToken(null);
  };

  const refreshProfile = async () => {
    if (!token) return;
    const profile = await userApi.profile(token);
    const updated = { ...user, ...profile };
    setUser(updated);
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...saved, user: updated }));
  };

  const value = {
    user,
    token,
    loading,
    login,
    register,
    logout,
    refreshProfile,
    isAdmin: user?.role === 'ADMIN',
    isInspector: user?.role === 'INSPECTOR',
    isUser: user?.role === 'USER',
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
