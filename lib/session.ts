import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

// The player's API token from the dashboard's loginWithGoogle.
//
// On Android and iOS it is kept in the device's secure storage
// (Keychain / Keystore), never in plain storage.
//
// expo-secure-store does not exist on the web, and browser storage
// (localStorage / sessionStorage) can be read by any script that runs on the
// page, so on the web the token is only kept in memory: reloading the page
// signs the player out. Remembering web sign-ins safely needs the dashboard
// to issue an httpOnly session cookie instead of a bearer token.
const TOKEN_KEY = 'hwc_quiz_token';
const USER_KEY = 'hwc_quiz_user';

const persistent = Platform.OS !== 'web';

let token: string | null = null;

export async function saveSession(newToken: string, user: object): Promise<void> {
  token = newToken;
  if (!persistent) return;
  await SecureStore.setItemAsync(TOKEN_KEY, newToken);
  await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user));
}

export async function loadSession<T>(): Promise<T | null> {
  if (!persistent) return null;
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
  if (!persistent) return;
  await SecureStore.deleteItemAsync(TOKEN_KEY);
  await SecureStore.deleteItemAsync(USER_KEY);
}

/** Headers for API calls that belong to the signed-in player. */
export function authHeaders(): Record<string, string> {
  return token ? { Authorization: `Bearer ${token}`, Accept: 'application/json' } : { Accept: 'application/json' };
}
