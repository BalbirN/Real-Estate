import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, setAuthToken } from '../lib/api';
import type { AuthSessionUser, RoleCode } from '../shared/types';

export interface AuthAccountSummary {
  email: string;
  fullName: string;
  role: RoleCode;
  territory: string;
  partnerName?: string;
}

interface AuthStatusResponse {
  configured: boolean;
  envOverride: boolean;
  accounts: AuthAccountSummary[];
}

interface AuthContextValue {
  user: AuthSessionUser | null;
  configured: boolean;
  envOverride: boolean;
  accounts: AuthAccountSummary[];
  loadingStatus: boolean;
  refreshStatus: () => Promise<void>;
  bootstrapPasscode: (passcode: string, email: string) => Promise<AuthSessionUser>;
  login: (email: string, passcode: string) => Promise<AuthSessionUser>;
  logout: () => void;
  supportImpersonate: (targetEmail: string) => Promise<AuthSessionUser>;
  exitImpersonation: () => Promise<AuthSessionUser>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthSessionUser | null>(null);
  const [configured, setConfigured] = useState(false);
  const [envOverride, setEnvOverride] = useState(false);
  const [accounts, setAccounts] = useState<AuthAccountSummary[]>([]);
  const [loadingStatus, setLoadingStatus] = useState(true);

  const refreshStatus = useCallback(async () => {
    setLoadingStatus(true);
    try {
      const data = await apiRequest<AuthStatusResponse>('/auth/status');
      setConfigured(data.configured);
      setEnvOverride(data.envOverride);
      setAccounts(data.accounts);
    } finally {
      setLoadingStatus(false);
    }
  }, []);

  useEffect(() => {
    refreshStatus();
  }, [refreshStatus]);

  const bootstrapPasscode = useCallback(async (passcode: string, email: string) => {
    const res = await apiRequest<{ token: string; user: AuthSessionUser }>('/auth/bootstrap', {
      method: 'POST',
      body: { passcode, email },
    });
    setAuthToken(res.token);
    setUser(res.user);
    setConfigured(true);
    return res.user;
  }, []);

  const login = useCallback(async (email: string, passcode: string) => {
    const res = await apiRequest<{ token: string; user: AuthSessionUser }>('/auth/login', {
      method: 'POST',
      body: { email, passcode },
    });
    setAuthToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const logout = useCallback(() => {
    setAuthToken(null);
    setUser(null);
  }, []);

  const supportImpersonate = useCallback(async (targetEmail: string) => {
    const res = await apiRequest<{ token: string; user: AuthSessionUser }>('/auth/support-impersonate', {
      method: 'POST',
      body: { targetEmail },
    });
    setAuthToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const exitImpersonation = useCallback(async () => {
    const res = await apiRequest<{ token: string; user: AuthSessionUser }>('/auth/support-impersonate', {
      method: 'POST',
      body: { exit: true },
    });
    setAuthToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        configured,
        envOverride,
        accounts,
        loadingStatus,
        refreshStatus,
        bootstrapPasscode,
        login,
        logout,
        supportImpersonate,
        exitImpersonation,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
