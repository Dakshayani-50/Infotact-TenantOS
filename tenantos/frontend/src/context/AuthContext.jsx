import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as authService from '../services/authService';
import { clearSession, getStoredUser, getToken, setSession, setStoredUser } from '../services/tokenStorage';
import { USE_MOCK } from '../constants';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getStoredUser());
  // With a real backend we verify the stored token once on start-up.
  const [loading, setLoading] = useState(Boolean(getToken()) && !USE_MOCK);

  useEffect(() => {
    if (!getToken() || USE_MOCK) {
      setLoading(false);
      return;
    }
    authService
      .me()
      .then((res) => {
        setUser(res.data.user);
        setStoredUser(res.data.user);
      })
      .catch(() => {
        clearSession();
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (email, password) => {
    const res = await authService.login({ email, password });
    const { token, user: loggedIn } = res.data;
    // Front-end guard only. The backend enforces this too, and is the real security boundary.
    if (loggedIn.role !== 'super_admin') {
      throw new Error('Access denied. Super Admin role required.');
    }
    setSession(token, loggedIn);
    setUser(loggedIn);
    return loggedIn;
  }, []);

  // NEW: Google / Microsoft sign-in (simulated in sample mode).
  const loginWithProvider = useCallback(async (provider, email) => {
    const { token, user: loggedIn } = (await authService.oauthLogin({ provider, email })).data;
    if (loggedIn.role !== 'super_admin') throw new Error('Access denied. Super Admin role required.');
    setSession(token, loggedIn);
    setUser(loggedIn);
    return loggedIn;
  }, []);

  const logout = useCallback(() => {
    clearSession();
    setUser(null);
  }, []);

  const updateUser = useCallback((next) => {
    setUser(next);
    setStoredUser(next);
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, loginWithProvider, logout, updateUser }),
    [user, loading, login, loginWithProvider, logout, updateUser],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
};