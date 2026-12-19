import { useEffect, useMemo, useState, type ReactNode } from "react";
import { setAuthToken } from "../api/client";
import { AuthApi } from "../api/endpoints";
import type { AccountResponse } from "../types/api";

import { AuthContext, type AuthState } from "./useAuth";

const STORAGE_KEY = "nivara.token";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(STORAGE_KEY));
  const [account, setAccount] = useState<AccountResponse | null>(null);
  const [loading, setLoading] = useState(!!token);

  useEffect(() => {
    setAuthToken(token);
    if (!token) return;
    let current = true;
    AuthApi.me()
      .then(account => { if (current) setAccount(account); })
      .catch(() => {
        if (!current) return;
        setAccount(null);
        setToken(null);
        localStorage.removeItem(STORAGE_KEY);
      })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [token]);

  const value = useMemo<AuthState>(
    () => ({
      token,
      account,
      loading: !!token && loading,
      async login(email, password) {
        const response = await AuthApi.login(email, password);
        localStorage.setItem(STORAGE_KEY, response.accessToken);
        setAuthToken(response.accessToken);
        setToken(response.accessToken);
        setAccount(response.account);
      },
      async register(fullName, email, password) {
        await AuthApi.register(fullName, email, password);
      },
      logout() {
        void navigator.serviceWorker?.getRegistration("/alerts")
          .then(r => r?.pushManager.getSubscription()).then(s => s?.unsubscribe()).catch(() => {});
        localStorage.removeItem(STORAGE_KEY);
        setToken(null);
        setAccount(null);
      },
    }),
    [token, account, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
