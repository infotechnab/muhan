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
import { addNetworkStateListener } from 'expo-network';

import { useReporter } from '@/context/ReporterContext';
import {
  loadOutbox,
  OutboxItem,
  outboxState,
  removeFromOutbox,
  retryInOutbox,
  SendResult,
  sendOutbox,
  subscribeOutbox,
} from '@/lib/outbox';

// Sends reports kept in the outbox while the app is open: when the reporter
// signs in, when the app comes back to the front, when the phone gets a
// connection, and on a timer that waits longer after each failed try.

/** Waits between tries, in seconds. The last one repeats. */
const BACKOFF = [30, 60, 120, 300, 600, 900];

const stopped = (result: SendResult) =>
  result.retry || result.signedOut || result.suspended;

const hasWaitingFor = (reporterId: number) =>
  outboxState().items.some(
    (item) => item.reporterId === reporterId && !item.problem,
  );

interface OutboxContextType {
  /** The signed-in reporter's reports, oldest first. */
  items: readonly OutboxItem[];
  /** How many of them will be sent on their own. */
  waiting: number;
  sendingId: string | null;
  sentCount: number;
  sendNow: () => Promise<void>;
  remove: (id: string) => Promise<void>;
  retry: (id: string) => Promise<void>;
}

const OutboxContext = createContext<OutboxContextType | undefined>(undefined);

export function OutboxProvider({ children }: { children: ReactNode }) {
  const { reporter, headers, expire, refresh } = useReporter();
  const [outbox, setOutbox] = useState(outboxState);
  const failures = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flushing = useRef(false);
  const flushRef = useRef<() => Promise<void>>(async () => undefined);

  useEffect(() => {
    const stop = subscribeOutbox(setOutbox);
    loadOutbox();
    return stop;
  }, []);

  // Suspended accounts can't send; their reports wait.
  const reporterId =
    reporter && reporter.status !== 'suspended' ? reporter.id : null;
  const items = useMemo(
    () =>
      reporter
        ? outbox.items.filter((item) => item.reporterId === reporter.id)
        : [],
    [outbox.items, reporter],
  );
  const waiting = items.filter((item) => !item.problem).length;

  // Refs only, so these never change.
  const cancelTimer = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }, []);
  const schedule = useCallback(
    (seconds: number) => {
      cancelTimer();
      timer.current = setTimeout(() => {
        timer.current = null;
        flushRef.current();
      }, seconds * 1000);
    },
    [cancelTimer],
  );

  const flush = useCallback(async () => {
    if (reporterId === null || flushing.current) return;
    flushing.current = true;
    cancelTimer();
    try {
      let result = await sendOutbox(reporterId, headers);
      // Reports kept while that run was going.
      for (let round = 0; round < 3 && !stopped(result); round++) {
        if (!hasWaitingFor(reporterId)) break;
        result = await sendOutbox(reporterId, headers);
      }
      if (result.signedOut) {
        await expire();
      } else if (result.suspended) {
        await refresh();
      } else if (result.retry) {
        schedule(BACKOFF[Math.min(failures.current, BACKOFF.length - 1)]);
        failures.current += 1;
      } else {
        failures.current = 0;
      }
    } finally {
      flushing.current = false;
    }
  }, [reporterId, headers, expire, refresh, cancelTimer, schedule]);

  // Kept current for the timer and listeners.
  useLayoutEffect(() => {
    flushRef.current = flush;
  });

  // On opening the app or signing in, and when the first report is kept.
  const hasWaiting = outbox.ready && waiting > 0;
  useEffect(() => {
    if (!hasWaiting || reporterId === null) return;
    const newest = outboxState().items.reduce(
      (latest, item) => Math.max(latest, Date.parse(item.savedAt) || 0),
      0,
    );
    // It was just kept because sending failed: wait before trying again.
    if (Date.now() - newest < 10_000) schedule(BACKOFF[0]);
    else flushRef.current();
  }, [hasWaiting, reporterId, schedule]);

  // Back in the front, or back online: try again straight away.
  useEffect(() => {
    const appState = AppState.addEventListener('change', (next) => {
      if (next === 'active') {
        failures.current = 0;
        flushRef.current();
      } else {
        cancelTimer();
      }
    });
    const network = addNetworkStateListener((event) => {
      if (event.isConnected && event.isInternetReachable !== false) {
        failures.current = 0;
        flushRef.current();
      }
    });
    return () => {
      appState.remove();
      network.remove();
      cancelTimer();
    };
  }, [cancelTimer]);

  const sendNow = useCallback(async () => {
    failures.current = 0;
    await flush();
  }, [flush]);

  const value = useMemo(
    () => ({
      items,
      waiting,
      sendingId: outbox.sendingId,
      sentCount: outbox.sentCount,
      sendNow,
      remove: removeFromOutbox,
      retry: async (id: string) => {
        await retryInOutbox(id);
        failures.current = 0;
        await flushRef.current();
      },
    }),
    [items, waiting, outbox.sendingId, outbox.sentCount, sendNow],
  );

  return (
    <OutboxContext.Provider value={value}>{children}</OutboxContext.Provider>
  );
}

export function useOutbox(): OutboxContextType {
  const context = useContext(OutboxContext);
  if (!context) throw new Error('useOutbox must be used inside OutboxProvider');
  return context;
}
