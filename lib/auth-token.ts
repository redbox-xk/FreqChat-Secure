import AsyncStorage from "@react-native-async-storage/async-storage";

let currentToken: string | null = null;

export async function loadStoredToken(): Promise<string | null> {
  try {
    const stored = await AsyncStorage.getItem("fc:authToken");
    currentToken = stored;
    return stored;
  } catch {
    return null;
  }
}

export async function storeAuthToken(token: string): Promise<void> {
  currentToken = token;
  await AsyncStorage.setItem("fc:authToken", token);
}

export async function clearAuthToken(): Promise<void> {
  currentToken = null;
  await AsyncStorage.removeItem("fc:authToken");
}

export function getAuthToken(): string | null {
  return currentToken;
}
