import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { APP_URL } from '@/constants/ApiConfig';
import { deleteSavedAlerts } from '@/lib/alerts';
import { deleteSavedDraft } from '@/lib/conflictDraft';
import { deleteSavedOutbox } from '@/lib/outbox';
import { deleteSavedSessions, type DeletedTokens } from '@/lib/session';

// What the app saves on a phone belongs to one dashboard: the sign-ins, and
// with them the quiz progress, the outbox, the alert settings and the
// conflict report draft. The outbox and the draft are matched to the reporter
// by id, and a new dashboard's database gives the same ids to other people.
// So the app keeps the address of the dashboard it saved them for, and when a
// build has another address it deletes all of them before anything is loaded
// or sent, and signs out of the old dashboard.
//
// Data saved before the app kept the address is deleted the same way, as
// there is no telling which dashboard it was for. The language and the saved
// safety guides stay. The web app saves none of it, so there is nothing to do
// there.

const SERVER_KEY = 'muhan.server';
const NOTICE_KEY = 'muhan.server.notice';
/** How long the old dashboard gets to sign out. */
const SIGN_OUT_TIMEOUT_MS = 10_000;

/** The address, with the scheme and host in lower case as they don't count. */
function serverId(url: string): string {
  const match = /^([a-z][a-z0-9+.-]*:\/\/[^/?#]*)(.*)$/i.exec(url);
  return match ? match[1].toLowerCase() + match[2] : url;
}

const current = serverId(APP_URL);

export type ServerDataStatus = 'ready' | 'failed';

let running: Promise<ServerDataStatus> | null = null;

/**
 * Deletes what was saved for another dashboard. Call before any of it is
 * loaded. 'failed' means some of it couldn't be deleted: the app must not
 * start, and can call this again.
 */
export function prepareServerData(): Promise<ServerDataStatus> {
  running ??= check().then((status) => {
    if (status === 'failed') running = null;
    return status;
  });
  return running;
}

async function check(): Promise<ServerDataStatus> {
  // Without an address the app doesn't start, so nothing is deleted yet.
  if (Platform.OS === 'web' || current === '') return 'ready';
  try {
    const saved = await AsyncStorage.getItem(SERVER_KEY);
    if (saved === current) return 'ready';

    const [outbox, draft, sessions, alerts] = await Promise.allSettled([
      deleteSavedOutbox(),
      deleteSavedDraft(),
      deleteSavedSessions(),
      deleteSavedAlerts(),
    ]);
    if (sessions.status === 'fulfilled' && saved)
      void signOutOfOldServer(saved, sessions.value);
    const deleted =
      (outbox.status === 'fulfilled' ? outbox.value : 0) +
      (draft.status === 'fulfilled' && draft.value ? 1 : 0);
    if (deleted > 0) await addToNotice(deleted);

    const failed = [outbox, draft, sessions, alerts].find(
      (result) => result.status === 'rejected',
    );
    if (failed) throw failed.reason;
    await AsyncStorage.setItem(SERVER_KEY, current);
    return 'ready';
  } catch (error) {
    console.warn('Could not delete the data saved for another server', error);
    return 'failed';
  }
}

/**
 * Revokes the deleted tokens on the dashboard that issued them, as Sign out
 * does. For the reporter, that also stops the nearby alerts it sends this
 * phone. Only tried once: if the dashboard can't be reached, its tokens are
 * no use to anyone, as no phone has them now, and it forgets the phone for
 * alerts after 30 days without hearing from it.
 */
async function signOutOfOldServer(
  server: string,
  tokens: DeletedTokens,
): Promise<void> {
  // Tokens only go over https.
  if (!/^https:\/\/[^\s/?#]+[^\s]*$/i.test(server)) return;
  const calls: [string, string | null][] = [
    ['logout/google', tokens.quiz],
    ['logout', tokens.reporter],
  ];
  await Promise.allSettled(
    calls.map(async ([path, token]) => {
      if (!token) return;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), SIGN_OUT_TIMEOUT_MS);
      try {
        await fetch(`${server}/api/v1/${path}`, {
          method: 'POST',
          headers: {
            Accept: 'application/json',
            Authorization: `Bearer ${token}`,
          },
          signal: controller.signal,
        });
      } catch {
        // Offline, or the old dashboard is gone.
      } finally {
        clearTimeout(timer);
      }
    }),
  );
}

async function addToNotice(reports: number): Promise<void> {
  await AsyncStorage.setItem(
    NOTICE_KEY,
    String((await readServerNotice()) + reports),
  );
}

/** How many unsent reports were deleted, until the person has been told. */
export async function readServerNotice(): Promise<number> {
  if (Platform.OS === 'web') return 0;
  try {
    const count = Number(await AsyncStorage.getItem(NOTICE_KEY));
    return Number.isInteger(count) && count > 0 ? count : 0;
  } catch {
    return 0;
  }
}

export async function dismissServerNotice(): Promise<void> {
  await AsyncStorage.removeItem(NOTICE_KEY).catch(() => undefined);
}
