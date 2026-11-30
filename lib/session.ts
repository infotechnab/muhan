import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

// API tokens from the dashboard. Muhan has two:
// - the quiz token from loginWithGoogle (quizSession)
// - the reporting token from phone + OTP sign-in (reporterSession)
//
// On Android and iOS a token is kept in the device's secure storage
// (Keychain / Keystore), never in plain storage.
//
// expo-secure-store does not exist on the web, and browser storage
// (localStorage / sessionStorage) can be read by any script that runs on the
// page, so on the web tokens are only kept in memory: reloading the page
// signs the person out. Remembering web sign-ins safely needs the dashboard
// to issue an httpOnly session cookie instead of a bearer token.

const persistent = Platform.OS !== 'web';

export interface SecureSession {
  save(token: string, user: object): Promise<void>;
  /** Updates the saved account details, keeping the token. */
  saveUser(user: object): Promise<void>;
  load<T>(): Promise<T | null>;
  clear(): Promise<void>;
  /** Headers for API calls made as this account. */
  headers(): Record<string, string>;
  hasToken(): boolean;
}

function createSession(tokenKey: string, userKey: string): SecureSession {
  let token: string | null = null;

  return {
    async save(newToken, user) {
      token = newToken;
      if (!persistent) return;
      await SecureStore.setItemAsync(tokenKey, newToken);
      await SecureStore.setItemAsync(userKey, JSON.stringify(user));
    },
    async saveUser(user) {
      if (!persistent || token === null) return;
      await SecureStore.setItemAsync(userKey, JSON.stringify(user));
    },
    async load<T>() {
      if (!persistent) return null;
      const [savedToken, savedUser] = await Promise.all([
        SecureStore.getItemAsync(tokenKey),
        SecureStore.getItemAsync(userKey),
      ]);
      if (!savedToken || !savedUser) return null;
      token = savedToken;
      return JSON.parse(savedUser) as T;
    },
    async clear() {
      token = null;
      if (!persistent) return;
      await SecureStore.deleteItemAsync(tokenKey);
      await SecureStore.deleteItemAsync(userKey);
    },
    headers() {
      const headers: Record<string, string> = { Accept: 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;
      return headers;
    },
    hasToken() {
      return token !== null;
    },
  };
}

const QUIZ_KEYS = ['muhan_quiz_token', 'muhan_quiz_user'] as const;
const REPORTER_KEYS = ['muhan_reporter_token', 'muhan_reporter_user'] as const;
// Builds before the server check kept the quiz sign-in under the HWC app's names.
const OLD_KEYS = ['hwc_quiz_token', 'hwc_quiz_user'] as const;

export const quizSession = createSession(...QUIZ_KEYS);
export const reporterSession = createSession(...REPORTER_KEYS);

/** The saved sign-in tokens, so the server that issued them can be told. */
export interface SavedTokens {
  quiz: string | null;
  reporter: string | null;
}

/**
 * Reads the saved tokens without loading the sign-ins. Only for
 * lib/serverData.ts. A token that can't be read counts as none.
 */
export async function savedTokens(): Promise<SavedTokens> {
  if (!persistent) return { quiz: null, reporter: null };
  const read = (key: string) => SecureStore.getItemAsync(key).catch(() => null);
  return { quiz: await read(QUIZ_KEYS[0]), reporter: await read(REPORTER_KEYS[0]) };
}

/**
 * Deletes every saved sign-in from this phone without loading it, including
 * those kept under the old names. Only for lib/serverData.ts, which runs it
 * before the app starts.
 */
export async function deleteSavedSessions(): Promise<void> {
  if (!persistent) return;
  for (const key of [...QUIZ_KEYS, ...REPORTER_KEYS, ...OLD_KEYS]) {
    await SecureStore.deleteItemAsync(key);
  }
}

/**
 * Deletes the saved quiz sign-in from this phone without loading it,
 * including one kept under the old names. Only for lib/serverData.ts.
 */
export async function deleteSavedQuizSession(): Promise<void> {
  if (!persistent) return;
  for (const key of [...QUIZ_KEYS, ...OLD_KEYS]) {
    await SecureStore.deleteItemAsync(key);
  }
}

// The quiz code uses these names.
export const saveSession = quizSession.save;
export const loadSession = quizSession.load;
export const clearSession = quizSession.clear;
export const authHeaders = quizSession.headers;
