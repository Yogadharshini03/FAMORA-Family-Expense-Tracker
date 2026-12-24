import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, clearToken, getToken, setToken } from '../services/api';

const AuthContext = createContext(null);

function normalizeAuthPayload(payload) {
  if (!payload) return { user: null, family: null };
  // Backend /auth/me returns a flat UserProfileDto; /login & /register return { token, user: UserProfileDto }
  const profile = payload.user ? payload.user : payload;
  const family = payload.family || (profile.familyId ? {
    id: profile.familyId,
    name: profile.familyName || 'My Family',
    currency: profile.currency || 'INR',
    inviteCode: profile.familyInviteCode || '',
    onboardingCompleted: Boolean(profile.onboardingCompleted),
    onboardingStep: profile.onboardingStep ?? 1,
    monthlyIncome: profile.familyMonthlyIncome ?? 0,
    monthlyBudget: profile.familyMonthlyBudget ?? 0,
    emergencyFundTargetMonths: profile.emergencyFundTargetMonths ?? 6,
  } : null);
  return { user: profile, family };
}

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
      const norm = normalizeAuthPayload(data);
      setUser(norm.user);
      setFamily(norm.family);
      setHideAmounts(Boolean(norm.user?.privacyHideAmounts));
      return norm;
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
    const norm = normalizeAuthPayload(data);
    setUser(norm.user);
    setFamily(norm.family);
    setHideAmounts(Boolean(norm.user?.privacyHideAmounts));
    return { ...data, ...norm };
  };

  const register = async (payload) => {
    const data = await api.post('/auth/register', payload);
    setToken(data.token, true);
    const norm = normalizeAuthPayload(data);
    setUser(norm.user);
    setFamily(norm.family);
    return { ...data, ...norm };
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
