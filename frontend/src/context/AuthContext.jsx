import { createContext, useCallback, useEffect, useState } from 'react';
import { authService } from '../services/authService';

export const AuthContext = createContext(null);

function getBrowserStorage() {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage || null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children, deferInitialStorage = false }) {
  const [user, setUser] = useState(() => {
    const storage = getBrowserStorage();
    if (!storage || deferInitialStorage) return null;
    try {
      const saved = storage.getItem('ea_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  const syncProfile = useCallback(async () => {
    const storage = getBrowserStorage();
    if (!storage) {
      setLoading(false);
      return;
    }
    try {
      const saved = storage.getItem('ea_user');
      if (saved) setUser(JSON.parse(saved));
    } catch {
      // Ignore malformed browser storage and continue with server profile sync.
    }
    const token = storage.getItem('ea_access_token');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const data = await authService.getProfile();
      if (data?.user) {
        setUser(data.user);
        storage.setItem('ea_user', JSON.stringify(data.user));
      }
    } catch {
      storage.removeItem('ea_access_token');
      storage.removeItem('ea_refresh_token');
      storage.removeItem('ea_user');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    syncProfile();
  }, [syncProfile]);

  const login = async (credentials) => {
    const data = await authService.login(credentials);
    const storage = getBrowserStorage();
    storage?.setItem('ea_access_token', data.access_token);
    storage?.setItem('ea_refresh_token', data.refresh_token);
    storage?.setItem('ea_user', JSON.stringify(data.user));
    setUser(data.user);
    return data;
  };

  const register = async (payload) => {
    return authService.register(payload);
  };

  const logout = () => {
    const storage = getBrowserStorage();
    storage?.removeItem('ea_access_token');
    storage?.removeItem('ea_refresh_token');
    storage?.removeItem('ea_user');
    setUser(null);
  };

  const updateLocalUser = (updatedUser) => {
    setUser(updatedUser);
    getBrowserStorage()?.setItem('ea_user', JSON.stringify(updatedUser));
  };

  const getDashboardPath = () => {
    if (!user) return '/login';
    if (user.role === 'ADMIN') return '/dashboard/admin';
    if (user.role === 'AGENT') return '/dashboard/agent';
    return '/dashboard/user';
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        syncProfile,
        updateLocalUser,
        getDashboardPath,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
