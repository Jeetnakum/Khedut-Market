import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import { getMe, demoLogin } from '../services/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => localStorage.getItem('km_token') || null);
  const [user, setUser] = useState(() => {
    const savedToken = localStorage.getItem('km_token');
    if (!savedToken) return null;
    const saved = localStorage.getItem('km_user');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        /* ignore */
      }
    }
    return null;
  });
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('km_token')));
  const switchingRef = useRef(false);

  axios.defaults.baseURL =
    import.meta.env.VITE_API_URL?.replace('/api', '') ||
    (import.meta.env.DEV ? '' : 'http://localhost:5000');
  if (token) {
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  }

  const login = useCallback((tokenVal, userData) => {
    localStorage.setItem('km_token', tokenVal);
    localStorage.setItem('km_user', JSON.stringify(userData));
    setToken(tokenVal);
    setUser(userData);
    axios.defaults.headers.common['Authorization'] = `Bearer ${tokenVal}`;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('km_token');
    localStorage.removeItem('km_user');
    setToken(null);
    setUser(null);
    delete axios.defaults.headers.common['Authorization'];
  }, []);

  const updateUser = useCallback((updatedUser) => {
    if (!updatedUser) return;
    localStorage.setItem('km_user', JSON.stringify(updatedUser));
    setUser(updatedUser);
  }, []);

  // Verify existing JWT with MongoDB backend on initial mount
  useEffect(() => {
    let active = true;
    const syncSession = async () => {
      const savedToken = localStorage.getItem('km_token');
      if (!savedToken) {
        if (active) setLoading(false);
        return;
      }
      try {
        const res = await getMe();
        if (active && res.data?.success && res.data?.user) {
          localStorage.setItem('km_user', JSON.stringify(res.data.user));
          setUser(res.data.user);
        }
      } catch (err) {
        if (err.response?.status === 401 && active) {
          logout();
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    syncSession();
    return () => {
      active = false;
    };
  }, [logout]);

  // Switch between roles cleanly via real backend demo-login endpoint
  const switchRole = useCallback(
    async (newRole) => {
      if (switchingRef.current) return;
      switchingRef.current = true;
      try {
        const res = await demoLogin(newRole);
        if (res.data?.success && res.data?.token && res.data?.user) {
          login(res.data.token, res.data.user);
          return res.data.user;
        }
      } catch (err) {
        console.error('Role switch error:', err?.response?.data?.message || err.message);
      } finally {
        switchingRef.current = false;
      }
      return null;
    },
    [login]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        logout,
        updateUser,
        switchRole,
        isAuthenticated: Boolean(token && user),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
