import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  apiRequest,
  getStoredToken,
  setStoredToken,
  setUnauthorizedHandler,
} from '../api/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => getStoredToken());
  const [checkingAuth, setCheckingAuth] = useState(() => Boolean(getStoredToken()));
  const [authNotice, setAuthNotice] = useState('');

  const clearSession = useCallback((notice = '') => {
    setStoredToken(null);
    setToken(null);
    setUser(null);
    setAuthNotice(notice);
  }, []);

  // Register global 401 handler so expired/invalid tokens auto-logout anywhere in the app
  useEffect(() => {
    setUnauthorizedHandler((message) => {
      clearSession(message || 'Your session expired. Please log in again.');
    });

    return () => setUnauthorizedHandler(null);
  }, [clearSession]);

  // Verify existing token on initial load
  useEffect(() => {
    let active = true;

    async function loadUser() {
      const existingToken = getStoredToken();
      if (!existingToken) {
        if (active) setCheckingAuth(false);
        return;
      }

      try {
        const data = await apiRequest('/auth/me');
        if (active) {
          setUser(data.user);
        }
      } catch (err) {
        if (active && err.status !== 401) {
          // Network or server error: keep checking clear so UI shows login
          clearSession('Could not verify your session. Please log in again.');
        }
      } finally {
        if (active) setCheckingAuth(false);
      }
    }

    loadUser();
    return () => {
      active = false;
    };
  }, [clearSession]);

  const register = useCallback(async ({ name, email, password }) => {
    const data = await apiRequest('/auth/register', {
      method: 'POST',
      body: { name, email, password },
      auth: false,
    });
    setStoredToken(data.token);
    setToken(data.token);
    setUser(data.user);
    setAuthNotice('');
    return data.user;
  }, []);

  const login = useCallback(async ({ email, password }) => {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: { email, password },
      auth: false,
    });
    setStoredToken(data.token);
    setToken(data.token);
    setUser(data.user);
    setAuthNotice('');
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      if (getStoredToken()) {
        await apiRequest('/auth/logout', { method: 'POST' });
      }
    } catch {
      // Logout is stateless; always clear local credentials even if the server call fails
    } finally {
      clearSession('');
    }
  }, [clearSession]);

  const clearNotice = useCallback(() => setAuthNotice(''), []);

  const value = {
    user,
    token,
    isAuthenticated: Boolean(user && token),
    checkingAuth,
    authNotice,
    clearNotice,
    register,
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
