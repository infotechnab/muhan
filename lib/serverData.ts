import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { APP_URL } from '@/constants/ApiConfig';
import { deleteSavedAlerts, savedAlertToken } from '@/lib/alerts';
import { deleteSavedDraft, hasSavedDraft } from '@/lib/conflictDraft';
import { countSavedOutbox, deleteSavedOutbox } from '@/lib/outbox';
import { deleteSavedSessions, savedTokens } from '@/lib/session';

// What the app saves on a phone belongs to one dashboard: the sign-ins, and
// with them the quiz progress, the outbox, the alert settings and the
// conflict report draft. The outbox and the draft are matched to the reporter
// by id, and a new dashboard's database gives the same ids to other people.
// So the app keeps the address of the dashboard it saved them for, and when a
// build has another address it deletes all of them before anything is loaded
// or sent. It also asks the old dashboard to end this phone's quiz sign-in
// and to stop sending it nearby alerts.
//
// Data saved before the app kept the address is deleted the same way, as
// there is no telling which dashboard it was for. The language and the saved
// safety guides stay. The web app saves none of it, so there is nothing to do
// there.

const SERVER_KEY = 'muhan.server';
const NOTICE_KEY = 'muhan.server.notice';
/**
 * The old address whose unsent reports are already in the notice ('' when
 * the data was saved before the app kept the address), so that trying again
 * after a failure doesn't count them twice.
 */
const COUNTED_KEY = 'muhan.server.counted';
/** How long the old dashboard gets to answer. */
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
 * loaded. 'failed' means it couldn't check or delete all of it: the app must
 * not start, and can call this again.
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

    // Before anything is deleted, so that a failed delete can't lose them:
    // the count for the notice, and the tokens for the old dashboard.
    await countForNotice(saved ?? '');
    const old = saved
      ? { ...(await savedTokens()), pushToken: await savedAlertToken() }
      : null;

    const results = await Promise.allSettled([
      deleteSavedOutbox(),
      deleteSavedDraft(),
      deleteSavedSessions(),
      deleteSavedAlerts(),
    ]);
    // Even if a delete failed: the phone is done with the old dashboard. A
    // second try asks again with what is left, which does no harm.
    if (saved && old) void signOutOfOldServer(saved, old);
    const failed = results.find((result) => result.status === 'rejected');
    if (failed) throw failed.reason;

    await AsyncStorage.setItem(SERVER_KEY, current);
    await AsyncStorage.removeItem(COUNTED_KEY).catch(() => undefined);
    return 'ready';
  } catch (error) {
    console.warn('Could not delete the data saved for another server', error);
    return 'failed';
  }
}

/**
 * Adds the unsent reports saved for the old dashboard (the outbox, and a
 * conflict report draft as one) to the notice, together with the mark that
 * they are counted. If that can't be saved, nothing is deleted.
 */
async function countForNotice(from: string): Promise<void> {
  if ((await AsyncStorage.getItem(COUNTED_KEY)) === from) return;
  const reports =
    (await countSavedOutbox()) + ((await hasSavedDraft()) ? 1 : 0);
  const entries: [string, string][] = [[COUNTED_KEY, from]];
  if (reports > 0) {
    const before = Number(await AsyncStorage.getItem(NOTICE_KEY));
    const total = (Number.isInteger(before) && before > 0 ? before : 0) + reports;
    entries.push([NOTICE_KEY, String(total)]);
  }
  await AsyncStorage.multiSet(entries);
}

/**
 * Asks the old dashboard to end this phone's quiz sign-in and to stop sending
 * it nearby alerts. The reporting sign-in can't be ended for one phone (the
 * dashboard's sign-out ends it everywhere, and deletes every phone's alerts),
 * so that token is left unused, as after an uninstall: no phone has it now.
 * Errors are ignored. If the dashboard can't be reached, it forgets the phone
 * for alerts after 30 days without hearing from it.
 */
async function signOutOfOldServer(
  server: string,
  old: { quiz: string | null; reporter: string | null; pushToken: string | null },
): Promise<void> {
  // Tokens only go over https.
  if (!/^https:\/\/[^\s/?#]+[^\s]*$/i.test(server)) return;
  const calls: { path: string; method: 'POST' | 'DELETE'; token: string | null; body?: object }[] = [
    { path: 'logout/google', method: 'POST', token: old.quiz },
    {
      path: 'alerts/device',
      method: 'DELETE',
      token: old.pushToken ? old.reporter : null,
      body: { push_token: old.pushToken },
    },
  ];
  await Promise.allSettled(
    calls.map(async ({ path, method, token, body }) => {
      if (!token) return;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), SIGN_OUT_TIMEOUT_MS);
      try {
        await fetch(`${server}/api/v1/${path}`, {
          method,
          headers: {
            Accept: 'application/json',
            Authorization: `Bearer ${token}`,
            ...(body ? { 'Content-Type': 'application/json' } : {}),
          },
          body: body ? JSON.stringify(body) : undefined,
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
