import * as SecureStore from 'expo-secure-store';

// The player's API token from the dashboard's loginWithGoogle. Kept in the
// device's secure storage (Keychain / Keystore), never in plain storage.
const TOKEN_KEY = 'hwc_quiz_token';
const USER_KEY = 'hwc_quiz_user';

let token: string | null = null;

export async function saveSession(newToken: string, user: object): Promise<void> {
  token = newToken;
  await SecureStore.setItemAsync(TOKEN_KEY, newToken);
  await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user));
}

export async function loadSession<T>(): Promise<T | null> {
  const [savedToken, savedUser] = await Promise.all([
    SecureStore.getItemAsync(TOKEN_KEY),
    SecureStore.getItemAsync(USER_KEY),
  ]);
  if (!savedToken || !savedUser) return null;
  token = savedToken;
  return JSON.parse(savedUser) as T;
}

export async function clearSession(): Promise<void> {
  token = null;
  await SecureStore.deleteItemAsync(TOKEN_KEY);
  await SecureStore.deleteItemAsync(USER_KEY);
}

/** Headers for API calls that belong to the signed-in player. */
export function authHeaders(): Record<string, string> {
  return token ? { Authorization: `Bearer ${token}`, Accept: 'application/json' } : { Accept: 'application/json' };
}
