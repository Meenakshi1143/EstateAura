import { createContext, useCallback, useEffect, useState } from 'react';
import { authService } from '../services/authService';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('ea_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  const syncProfile = useCallback(async () => {
    const token = localStorage.getItem('ea_access_token');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const data = await authService.getProfile();
      if (data?.user) {
        setUser(data.user);
        localStorage.setItem('ea_user', JSON.stringify(data.user));
      }
    } catch {
      localStorage.removeItem('ea_access_token');
      localStorage.removeItem('ea_refresh_token');
      localStorage.removeItem('ea_user');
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
    localStorage.setItem('ea_access_token', data.access_token);
    localStorage.setItem('ea_refresh_token', data.refresh_token);
    localStorage.setItem('ea_user', JSON.stringify(data.user));
    setUser(data.user);
    return data;
  };

  const register = async (payload) => {
    const data = await authService.register(payload);
    localStorage.setItem('ea_access_token', data.access_token);
    localStorage.setItem('ea_refresh_token', data.refresh_token);
    localStorage.setItem('ea_user', JSON.stringify(data.user));
    setUser(data.user);
    return data;
  };

  const logout = () => {
    localStorage.removeItem('ea_access_token');
    localStorage.removeItem('ea_refresh_token');
    localStorage.removeItem('ea_user');
    setUser(null);
  };

  const updateLocalUser = (updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem('ea_user', JSON.stringify(updatedUser));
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
