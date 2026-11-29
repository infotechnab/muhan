import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';

import { setting } from '@/constants/runtimeEnv';
import { request, ReporterError } from '@/lib/reporter';

// Nearby wildlife alerts: when someone reports a dangerous animal, the
// dashboard sends a push notification to phones within 5 km, through Expo's
// push service (see the dashboard's App\Support\ExpoPush). The distance is the
// dashboard's SIGHTING_ALERT_RADIUS_KM; alerts.body says 5 km, so change both.
//
// Alerts are off until the reporter turns them on. Then the phone sends the
// dashboard its push token and where it is, rounded to two decimals (about
// 1 km); the exact position never leaves the phone. Turning alerts off, or
// signing out, deletes both from the server.
//
// The web app can't get push notifications here, so alerts are for the
// Android and iOS apps. A build needs EXPO_PUBLIC_NEARBY_ALERTS=on and an
// EAS project id (for Expo push tokens).

const KEY = 'muhan_alerts_v1';
export const ALERT_CHANNEL = 'alerts';
/** The position is sent again after this long, if the phone moved. */
const REFRESH_MS = 6 * 60 * 60 * 1000;

const projectId: string | undefined =
  Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;

/** Whether this build offers alerts at all. */
export const alertsEnabled =
  setting(
    'EXPO_PUBLIC_NEARBY_ALERTS',
    process.env.EXPO_PUBLIC_NEARBY_ALERTS,
  ) === 'on';
/** Whether this phone can get them (not the web, and set up for push). */
export const alertsSupported =
  alertsEnabled && Platform.OS !== 'web' && !!projectId;

export interface AlertSettings {
  version: 1;
  reporterId: number;
  token: string;
  lat: number;
  long: number;
  updatedAt: string;
}

export type AlertErrorCode =
  | 'notifications_denied'
  | 'location_denied'
  | 'no_location'
  | 'no_token'
  | 'network'
  | 'server';

export class AlertError extends Error {
  constructor(public code: AlertErrorCode) {
    super(code);
  }
}

const rounded = (value: number) => Math.round(value * 100) / 100;

export async function loadAlertSettings(
  reporterId: number,
): Promise<AlertSettings | null> {
  if (!alertsSupported) return null;
  try {
    const saved = await AsyncStorage.getItem(KEY);
    const settings = saved ? (JSON.parse(saved) as AlertSettings) : null;
    return settings?.version === 1 && settings.reporterId === reporterId
      ? settings
      : null;
  } catch {
    return null;
  }
}

/** Forgets the settings on this phone only, e.g. after signing out. */
export async function forgetAlerts(): Promise<void> {
  if (!alertsSupported) return;
  await AsyncStorage.removeItem(KEY).catch(() => undefined);
}

/**
 * The push token in the saved settings, whoever they are for, even in a build
 * that doesn't offer alerts. Only for lib/serverData.ts, so that it can tell
 * the old server to stop sending alerts to this phone.
 */
export async function savedAlertToken(): Promise<string | null> {
  if (Platform.OS === 'web') return null;
  try {
    const saved = await AsyncStorage.getItem(KEY);
    const token = saved ? JSON.parse(saved)?.token : null;
    return typeof token === 'string' && token !== '' ? token : null;
  } catch {
    return null;
  }
}

/**
 * Deletes the saved settings on this phone, even in a build that doesn't
 * offer alerts. Only for lib/serverData.ts. If the old server can't be told
 * to stop, it forgets the phone after 30 days without hearing from it.
 */
export async function deleteSavedAlerts(): Promise<void> {
  if (Platform.OS === 'web') return;
  await AsyncStorage.removeItem(KEY);
}

/**
 * Has the saved settings sent to the dashboard again when the app opens, as
 * if they were old, in case it has forgotten this phone. Only for
 * lib/serverData.ts.
 */
export async function refreshSavedAlertsSoon(): Promise<void> {
  if (Platform.OS === 'web') return;
  const saved = await AsyncStorage.getItem(KEY);
  let settings: unknown = null;
  try {
    settings = saved ? JSON.parse(saved) : null;
  } catch {
    return;
  }
  if (typeof settings !== 'object' || settings === null) return;
  await AsyncStorage.setItem(
    KEY,
    JSON.stringify({ ...settings, updatedAt: new Date(0).toISOString() }),
  );
}

/** The Android channel the alerts arrive on: loud, as they are warnings. */
export async function prepareAlertChannel(
  name: string,
  description: string,
): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(ALERT_CHANNEL, {
    name,
    description,
    // eslint-disable-next-line import/namespace -- it is exported; the rule can't read the compiled enum.
    importance: Notifications.AndroidImportance.HIGH,
    sound: 'default',
    vibrationPattern: [0, 400, 200, 400],
    lightColor: '#B42318',
  });
}

async function allowNotifications(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}

async function currentPosition(ask: boolean) {
  const permission = ask
    ? await Location.requestForegroundPermissionsAsync()
    : await Location.getForegroundPermissionsAsync();
  if (!permission.granted) throw new AlertError('location_denied');
  const position =
    (await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    }).catch(() => null)) ??
    (await Location.getLastKnownPositionAsync().catch(() => null));
  if (!position) throw new AlertError('no_location');
  return {
    lat: rounded(position.coords.latitude),
    long: rounded(position.coords.longitude),
  };
}

async function pushToken(): Promise<string> {
  try {
    return (await Notifications.getExpoPushTokenAsync({ projectId })).data;
  } catch (error) {
    console.warn('Could not get a push token', error);
    throw new AlertError('no_token');
  }
}

async function call(
  method: 'POST' | 'DELETE',
  body: object,
  headers: Record<string, string>,
) {
  try {
    await request('alerts/device', {
      method,
      headers,
      body: JSON.stringify(body),
    });
  } catch (error) {
    // Signed out on the server: the caller signs out here too.
    if (error instanceof ReporterError && error.code === 'unauthorized')
      throw error;
    throw new AlertError(
      error instanceof ReporterError && error.code === 'network'
        ? 'network'
        : 'server',
    );
  }
}

async function register(
  reporterId: number,
  token: string,
  position: { lat: number; long: number },
  headers: Record<string, string>,
): Promise<AlertSettings> {
  await call(
    'POST',
    { push_token: token, platform: Platform.OS, ...position },
    headers,
  );
  const settings: AlertSettings = {
    version: 1,
    reporterId,
    token,
    ...position,
    updatedAt: new Date().toISOString(),
  };
  await AsyncStorage.setItem(KEY, JSON.stringify(settings));
  return settings;
}

/** Asks for notifications and location, then turns alerts on. */
export async function turnOnAlerts(
  reporterId: number,
  headers: Record<string, string>,
): Promise<AlertSettings> {
  if (!alertsSupported) throw new AlertError('no_token');
  if (!(await allowNotifications()))
    throw new AlertError('notifications_denied');
  const position = await currentPosition(true);
  const token = await pushToken();
  return register(reporterId, token, position, headers);
}

export async function turnOffAlerts(
  settings: AlertSettings,
  headers: Record<string, string>,
): Promise<void> {
  await call('DELETE', { push_token: settings.token }, headers);
  await AsyncStorage.removeItem(KEY);
}

/**
 * Every few hours, sends the position (the phone may have moved) and the
 * token (it can change) again. Never asks for permission: if location was
 * taken away, alerts stay where they were.
 */
export async function refreshAlerts(
  settings: AlertSettings,
  headers: Record<string, string>,
): Promise<AlertSettings> {
  if (Date.now() - Date.parse(settings.updatedAt) < REFRESH_MS) return settings;
  let position = { lat: settings.lat, long: settings.long };
  try {
    position = await currentPosition(false);
  } catch {
    // Keep the old position.
  }
  const token = await pushToken().catch(() => settings.token);
  const next = await register(settings.reporterId, token, position, headers);
  if (token !== settings.token)
    await call('DELETE', { push_token: settings.token }, headers).catch(
      () => undefined,
    );
  return next;
}
