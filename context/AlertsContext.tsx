import React, {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState } from 'react-native';
import { router } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { useTranslation } from 'react-i18next';

import { useReporter } from '@/context/ReporterContext';
import {
  AlertError,
  AlertErrorCode,
  alertsSupported,
  AlertSettings,
  loadAlertSettings,
  prepareAlertChannel,
  refreshAlerts,
  turnOffAlerts,
  turnOnAlerts,
} from '@/lib/alerts';
import { ReporterError } from '@/lib/reporter';

// Nearby wildlife alerts for the signed-in reporter (see lib/alerts.ts).

if (alertsSupported) {
  // A warning shows even while Muhan is open.
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

interface AlertsContextType {
  supported: boolean;
  /** null while loading or when off. */
  settings: AlertSettings | null;
  busy: boolean;
  error: AlertErrorCode | null;
  turnOn: () => Promise<void>;
  turnOff: () => Promise<void>;
}

const AlertsContext = createContext<AlertsContextType | undefined>(undefined);

export function AlertsProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const { reporter, headers, expire } = useReporter();
  const [settings, setSettings] = useState<AlertSettings | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<AlertErrorCode | null>(null);
  const reporterId = reporter?.id ?? null;

  const channelName = t('alerts.channelName');
  const channelDescription = t('alerts.channelDescription');
  useEffect(() => {
    if (alertsSupported)
      prepareAlertChannel(channelName, channelDescription).catch(
        () => undefined,
      );
  }, [channelName, channelDescription]);

  // This reporter's settings, or none after signing out.
  useEffect(() => {
    let cancelled = false;
    if (reporterId === null) {
      Promise.resolve().then(() => {
        if (!cancelled) setSettings(null);
      });
    } else {
      loadAlertSettings(reporterId).then((saved) => {
        if (!cancelled) setSettings(saved);
      });
    }
    return () => {
      cancelled = true;
    };
  }, [reporterId]);

  const handle = useCallback(
    async (failure: unknown) => {
      if (failure instanceof ReporterError && failure.code === 'unauthorized') {
        await expire();
        return;
      }
      setError(failure instanceof AlertError ? failure.code : 'server');
    },
    [expire],
  );

  // Keeps the position and token fresh when Muhan comes to the front.
  const refresh = useCallback(async () => {
    if (!settings) return;
    try {
      const next = await refreshAlerts(settings, headers());
      if (next !== settings) setSettings(next);
    } catch (failure) {
      if (failure instanceof ReporterError && failure.code === 'unauthorized')
        await expire();
      // Otherwise try again next time.
    }
  }, [settings, headers, expire]);
  const refreshRef = useRef(refresh);
  useLayoutEffect(() => {
    refreshRef.current = refresh;
  });
  const hasSettings = settings !== null;
  useEffect(() => {
    if (!hasSettings) return;
    refreshRef.current();
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') refreshRef.current();
    });
    return () => subscription.remove();
  }, [hasSettings]);

  const turnOn = useCallback(async () => {
    if (reporterId === null || busy) return;
    setBusy(true);
    setError(null);
    try {
      setSettings(await turnOnAlerts(reporterId, headers()));
    } catch (failure) {
      await handle(failure);
    } finally {
      setBusy(false);
    }
  }, [reporterId, busy, headers, handle]);

  const turnOff = useCallback(async () => {
    if (!settings || busy) return;
    setBusy(true);
    setError(null);
    try {
      await turnOffAlerts(settings, headers());
      setSettings(null);
    } catch (failure) {
      await handle(failure);
    } finally {
      setBusy(false);
    }
  }, [settings, busy, headers, handle]);

  const value = useMemo(
    () => ({
      supported: alertsSupported,
      settings,
      busy,
      error,
      turnOn,
      turnOff,
    }),
    [settings, busy, error, turnOn, turnOff],
  );

  return (
    <AlertsContext.Provider value={value}>
      {children}
      {/* After the screens, so they are ready to open. */}
      {alertsSupported ? <OpenTappedAlert /> : null}
    </AlertsContext.Provider>
  );
}

/** Tapping an alert opens the Report tab, with the emergency numbers. */
function OpenTappedAlert() {
  const response = Notifications.useLastNotificationResponse();
  const handled = useRef<string | null>(null);
  useEffect(() => {
    if (!response) return;
    const id = response.notification.request.identifier;
    if (handled.current === id) return;
    handled.current = id;
    // So it isn't handled again the next time Muhan opens.
    Notifications.clearLastNotificationResponse();
    if (response.notification.request.content.data?.type === 'sighting')
      router.push('/report');
  }, [response]);
  return null;
}

export function useAlerts(): AlertsContextType {
  const context = useContext(AlertsContext);
  if (!context) throw new Error('useAlerts must be used inside AlertsProvider');
  return context;
}
