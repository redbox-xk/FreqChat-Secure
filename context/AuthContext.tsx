import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  loadStoredToken,
  storeAuthToken,
  clearAuthToken,
  getAuthToken,
} from "@/lib/auth-token";
import { apiRequest, getApiUrl } from "@/lib/query-client";

export interface FreqUser {
  cryptId: string;
  frequencyKey?: string;
  createdAt?: number;
}

interface AuthContextType {
  user: FreqUser | null;
  isLoading: boolean;
  register: (cryptId: string, password: string) => Promise<{ frequencyKey: string }>;
  loginWithCredentials: (cryptId: string, password: string) => Promise<void>;
  loginWithFrequencyKey: (key: string) => Promise<void>;
  logout: () => Promise<void>;
  verifyCredential: (credential: string, isKey?: boolean) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<FreqUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const token = await loadStoredToken();
        if (token) {
          const res = await fetch(new URL("/api/auth/me", getApiUrl()).toString(), {
            headers: { "X-Auth-Token": token },
          });
          if (res.ok) {
            const u = await res.json();
            const storedKey = await AsyncStorage.getItem("fc:frequencyKey");
            setUser({ ...u, frequencyKey: storedKey ?? undefined });
          } else {
            await clearAuthToken();
          }
        }
      } catch {
        await clearAuthToken();
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  const register = useCallback(async (cryptId: string, password: string) => {
    const res = await apiRequest("POST", "/api/auth/register", { cryptId, password });
    const data = await res.json();
    await storeAuthToken(data.token);
    await AsyncStorage.setItem("fc:frequencyKey", data.frequencyKey);
    setUser({ cryptId: data.cryptId, frequencyKey: data.frequencyKey });
    return { frequencyKey: data.frequencyKey as string };
  }, []);

  const loginWithCredentials = useCallback(async (cryptId: string, password: string) => {
    const res = await apiRequest("POST", "/api/auth/login", { cryptId, password });
    const data = await res.json();
    await storeAuthToken(data.token);
    const storedKey = await AsyncStorage.getItem("fc:frequencyKey");
    setUser({ cryptId: data.cryptId, frequencyKey: storedKey ?? undefined });
  }, []);

  const loginWithFrequencyKey = useCallback(async (frequencyKey: string) => {
    const res = await apiRequest("POST", "/api/auth/login-key", { frequencyKey });
    const data = await res.json();
    await storeAuthToken(data.token);
    await AsyncStorage.setItem("fc:frequencyKey", frequencyKey);
    setUser({ cryptId: data.cryptId, frequencyKey });
  }, []);

  const logout = useCallback(async () => {
    try {
      if (getAuthToken()) await apiRequest("POST", "/api/auth/logout", {});
    } catch {}
    await clearAuthToken();
    await AsyncStorage.removeItem("fc:frequencyKey");
    setUser(null);
  }, []);

  const verifyCredential = useCallback(async (credential: string, isKey = false): Promise<boolean> => {
    try {
      const body = isKey ? { frequencyKey: credential } : { password: credential };
      const res = await apiRequest("POST", "/api/auth/verify", body);
      const data = await res.json();
      return data.valid === true;
    } catch {
      return false;
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, isLoading, register, loginWithCredentials, loginWithFrequencyKey, logout, verifyCredential }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
