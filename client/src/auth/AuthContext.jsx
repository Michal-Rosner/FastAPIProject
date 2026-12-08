import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { refreshAccessToken, setAuthHandlers } from '../api/client';
import { isTokenExpired, tokenStorage, userFromToken } from './tokenStorage';
import { resetIdleTimer, useIdleLogout } from './useIdleLogout';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const [user, setUser] = useState(() => userFromToken(tokenStorage.getAccess()));
  const [ready, setReady] = useState(false);

  const clearSession = useCallback(() => {
    const refreshToken = tokenStorage.getRefresh();
    tokenStorage.clear();
    setUser(null);
    // Ask the server to revoke the refresh token. Not awaited: logout must work offline too.
    if (refreshToken) axios.post('/api/auth/logout', { refresh_token: refreshToken }).catch(() => {});
  }, []);

  const login = useCallback(async (email, password) => {
    const { data } = await axios.post('/api/auth/login', { email, password });
    tokenStorage.set(data.access_token, data.refresh_token);
    resetIdleTimer();
    setUser(userFromToken(data.access_token));
  }, []);

  // reason: 'manual' | 'idle'
  const logout = useCallback(
    (reason = 'manual') => {
      clearSession();
      const message = reason === 'idle' ? 'נותקת אוטומטית לאחר 15 דקות ללא פעילות' : undefined;
      navigate('/login', { replace: true, state: { message } });
    },
    [clearSession, navigate],
  );

  // Connect the API layer to the auth state.
  useEffect(() => {
    setAuthHandlers({
      onTokenRefreshed: (token) => setUser(userFromToken(token)),
      onSessionExpired: () => {
        clearSession();
        navigate('/401', { replace: true });
      },
      onForbidden: () => navigate('/403'),
    });
  }, [clearSession, navigate]);

  // On page load: if the stored access token expired, refresh it before rendering protected pages.
  useEffect(() => {
    const token = tokenStorage.getAccess();
    if (token && isTokenExpired(token)) {
      refreshAccessToken()
        .catch(() => clearSession())
        .finally(() => setReady(true));
    } else {
      setReady(true);
    }
  }, [clearSession]);

  // Keep all open tabs in sync: logging in, out or refreshing in one tab updates the others.
  // (The "storage" event fires only in the other tabs, never in the tab that made the change.)
  useEffect(() => {
    const onStorage = (event) => {
      if (event.key === 'accessToken' || event.key === null) {
        // No token means the user logged out; ProtectedRoute then sends this tab to the login page.
        setUser(userFromToken(tokenStorage.getAccess()));
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useIdleLogout(Boolean(user), () => logout('idle'));

  const value = useMemo(
    () => ({
      user,
      ready,
      login,
      logout,
      hasPermission: (permission) => Boolean(user?.permissions.includes(permission)),
    }),
    [user, ready, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}
