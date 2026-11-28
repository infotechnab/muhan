import React, {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { reporterSession } from '@/lib/session';
import { fetchReporter, logout, Reporter, ReporterError } from '@/lib/reporter';
import { clearDraft } from '@/lib/conflictDraft';
import { clearOutbox } from '@/lib/outbox';
import { forgetAlerts } from '@/lib/alerts';

// The phone sign-in used for reporting. It is separate from the quiz sign-in
// (Google or guest): people can play quizzes without giving a phone number.

interface ReporterContextType {
  reporter: Reporter | null;
  isLoading: boolean;
  signIn: (token: string, reporter: Reporter) => Promise<void>;
  signOut: () => Promise<void>;
  /** Reloads the membership status from the server. */
  refresh: () => Promise<void>;
  /**
   * Signs out on this device after the server rejected the token. Reports
   * waiting to be sent are kept, and sent after signing in again.
   */
  expire: () => Promise<void>;
  /** Headers for API calls made as the reporter. */
  headers: () => Record<string, string>;
}

const ReporterContext = createContext<ReporterContextType | undefined>(
  undefined,
);

export function ReporterProvider({ children }: { children: ReactNode }) {
  const [reporter, setReporter] = useState<Reporter | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const signOutLocally = useCallback(async () => {
    setReporter(null);
    await reporterSession.clear().catch(() => undefined);
    // An unsent report holds other people's details: it goes too.
    await clearDraft().catch(() => undefined);
    // The server deletes this phone's alerts on sign-out, or after 30 days
    // without the app checking in.
    await forgetAlerts();
  }, []);

  const refreshFrom = useCallback(
    async (current: Reporter) => {
      try {
        const latest = await fetchReporter(
          current.id,
          reporterSession.headers(),
        );
        // Signed out while the request was on its way.
        if (!reporterSession.hasToken()) return;
        setReporter(latest);
        await reporterSession.saveUser(latest);
      } catch (error) {
        // A revoked token signs the reporter out; being offline doesn't.
        if (error instanceof ReporterError && error.code === 'unauthorized') {
          await signOutLocally();
        }
      }
    },
    [signOutLocally],
  );

  useEffect(() => {
    reporterSession
      .load<Reporter>()
      .then((saved) => {
        setReporter(saved);
        if (saved) refreshFrom(saved);
      })
      .catch(() => setReporter(null))
      .finally(() => setIsLoading(false));
  }, [refreshFrom]);

  const signIn = useCallback(async (token: string, next: Reporter) => {
    await reporterSession.save(token, next);
    setReporter(next);
  }, []);

  const signOut = useCallback(async () => {
    const id = reporter?.id;
    try {
      await logout(reporterSession.headers());
    } catch {
      // Still sign out on this device if the server can't be reached.
    }
    await signOutLocally();
    // Signing out on purpose also deletes reports not sent yet: they hold
    // other people's details. The Profile card warns before this.
    if (id !== undefined) await clearOutbox(id).catch(() => undefined);
  }, [reporter, signOutLocally]);

  const refresh = useCallback(async () => {
    if (reporter) await refreshFrom(reporter);
  }, [reporter, refreshFrom]);

  const value = useMemo(
    () => ({
      reporter,
      isLoading,
      signIn,
      signOut,
      refresh,
      expire: signOutLocally,
      headers: reporterSession.headers,
    }),
    [reporter, isLoading, signIn, signOut, refresh, signOutLocally],
  );

  return (
    <ReporterContext.Provider value={value}>
      {children}
    </ReporterContext.Provider>
  );
}

export function useReporter(): ReporterContextType {
  const context = useContext(ReporterContext);
  if (!context)
    throw new Error('useReporter must be used inside ReporterProvider');
  return context;
}
