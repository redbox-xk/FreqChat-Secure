import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

export interface FreqUser {
  cryptId: string;
  passwordHash: string;
  frequencyKey: string;
  displayName: string;
  createdAt: number;
}

interface AuthContextType {
  user: FreqUser | null;
  isLoading: boolean;
  register: (cryptId: string, password: string) => Promise<{ frequencyKey: string }>;
  loginWithCredentials: (cryptId: string, password: string) => Promise<void>;
  loginWithFrequencyKey: (key: string) => Promise<void>;
  logout: () => Promise<void>;
  verifySession: (password: string) => boolean;
  verifySessionKey: (key: string) => boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

const STORAGE_CURRENT_USER = "fc:currentUser";
const STORAGE_NETWORK = "fc:network";

function simpleHash(str: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0, ch; i < str.length; i++) {
    ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const v1 = (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(16, "0");
  return v1;
}

function generateFrequencyKey(): string {
  const chars = "abcdef0123456789";
  let key = "";
  for (let i = 0; i < 64; i++) {
    key += chars[Math.floor(Math.random() * 16)];
  }
  return key;
}

async function getNetwork(): Promise<FreqUser[]> {
  try {
    const data = await AsyncStorage.getItem(STORAGE_NETWORK);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

async function saveToNetwork(user: FreqUser): Promise<void> {
  const network = await getNetwork();
  const existing = network.findIndex((u) => u.cryptId === user.cryptId);
  if (existing >= 0) {
    network[existing] = user;
  } else {
    network.push(user);
  }
  await AsyncStorage.setItem(STORAGE_NETWORK, JSON.stringify(network));
}

export async function searchNetwork(query: string): Promise<FreqUser[]> {
  const network = await getNetwork();
  const q = query.toLowerCase();
  return network.filter((u) => u.cryptId.toLowerCase().includes(q));
}

export async function getUserByCryptId(cryptId: string): Promise<FreqUser | null> {
  const network = await getNetwork();
  return network.find((u) => u.cryptId === cryptId) || null;
}

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<FreqUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_CURRENT_USER)
      .then((data) => {
        if (data) setUser(JSON.parse(data));
      })
      .finally(() => setIsLoading(false));
  }, []);

  const register = useCallback(async (cryptId: string, password: string) => {
    const network = await getNetwork();
    if (network.some((u) => u.cryptId === cryptId)) {
      throw new Error("This CryptID is already taken");
    }
    const passwordHash = simpleHash(password + cryptId);
    const frequencyKey = generateFrequencyKey();
    const newUser: FreqUser = {
      cryptId,
      passwordHash,
      frequencyKey,
      displayName: cryptId,
      createdAt: Date.now(),
    };
    await saveToNetwork(newUser);
    await AsyncStorage.setItem(STORAGE_CURRENT_USER, JSON.stringify(newUser));
    setUser(newUser);
    return { frequencyKey };
  }, []);

  const loginWithCredentials = useCallback(async (cryptId: string, password: string) => {
    const network = await getNetwork();
    const found = network.find((u) => u.cryptId === cryptId);
    if (!found) throw new Error("CryptID not found");
    const hash = simpleHash(password + cryptId);
    if (hash !== found.passwordHash) throw new Error("Invalid password");
    await AsyncStorage.setItem(STORAGE_CURRENT_USER, JSON.stringify(found));
    setUser(found);
  }, []);

  const loginWithFrequencyKey = useCallback(async (key: string) => {
    const network = await getNetwork();
    const found = network.find((u) => u.frequencyKey === key.trim());
    if (!found) throw new Error("Invalid frequency key");
    await AsyncStorage.setItem(STORAGE_CURRENT_USER, JSON.stringify(found));
    setUser(found);
  }, []);

  const logout = useCallback(async () => {
    await AsyncStorage.removeItem(STORAGE_CURRENT_USER);
    setUser(null);
  }, []);

  const verifySession = useCallback(
    (password: string): boolean => {
      if (!user) return false;
      const hash = simpleHash(password + user.cryptId);
      return hash === user.passwordHash;
    },
    [user]
  );

  const verifySessionKey = useCallback(
    (key: string): boolean => {
      if (!user) return false;
      return key.trim() === user.frequencyKey;
    },
    [user]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        register,
        loginWithCredentials,
        loginWithFrequencyKey,
        logout,
        verifySession,
        verifySessionKey,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
