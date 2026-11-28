import { Platform } from 'react-native';

// Settings for the web app can also come from the server it runs on. The
// Docker image writes /env.js from the container's EXPO_PUBLIC_* variables
// when it starts (docker/05-muhan-env.envsh), and index.html loads it before
// the app. So one image works for the test and the live server.
//
// The Android and iOS apps only use the values built in from .env.

type Settings = Record<string, unknown>;

const fromServer: Settings =
  Platform.OS === 'web' && typeof window !== 'undefined'
    ? ((window as unknown as { __MUHAN_ENV__?: Settings }).__MUHAN_ENV__ ?? {})
    : {};

/**
 * The server's value for a setting, or else the one built into the app.
 * Pass the built-in value as `process.env.EXPO_PUBLIC_…` written out in full,
 * so that Expo can build it in.
 */
export function setting(
  name: `EXPO_PUBLIC_${string}`,
  builtIn: string | undefined,
): string | undefined {
  const value = fromServer[name];
  return typeof value === 'string' && value !== '' ? value : builtIn;
}
