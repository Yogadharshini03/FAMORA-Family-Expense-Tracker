import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, clearToken, getToken, setToken } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [family, setFamily] = useState(null);
  const [loading, setLoading] = useState(true);
  const [hideAmounts, setHideAmounts] = useState(false);

  const refreshMe = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setUser(null);
      setFamily(null);
      setLoading(false);
      return null;
    }
    try {
      const data = await api.get('/auth/me');
      setUser(data.user);
      setFamily(data.family);
      setHideAmounts(Boolean(data.user?.privacyHideAmounts));
      return data;
    } catch {
      clearToken();
      setUser(null);
      setFamily(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const login = async (email, password, rememberMe = true) => {
    const data = await api.post('/auth/login', { email, password, rememberMe });
    setToken(data.token, rememberMe);
    setUser(data.user);
    setFamily(data.family);
    setHideAmounts(Boolean(data.user?.privacyHideAmounts));
    return data;
  };

  const register = async (payload) => {
    const data = await api.post('/auth/register', payload);
    setToken(data.token, true);
    setUser(data.user);
    setFamily(data.family);
    return data;
  };

  const logout = () => {
    clearToken();
    setUser(null);
    setFamily(null);
  };

  const currency = family?.currency || user?.currency || 'INR';

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        family,
        setFamily,
        currency,
        loading,
        hideAmounts,
        setHideAmounts,
        login,
        register,
        logout,
        refreshMe,
        refreshProfile: refreshMe,
        isAdmin: user?.role === 'ADMIN',
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
