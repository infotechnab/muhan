import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { APP_URL } from '@/constants/ApiConfig';
import { deleteSavedAlerts, refreshSavedAlertsSoon, savedAlertToken } from '@/lib/alerts';
import { deleteSavedDraft, hasSavedDraft } from '@/lib/conflictDraft';
import { countSavedOutbox, deleteSavedOutbox } from '@/lib/outbox';
import { deleteSavedQuizSession, deleteSavedSessions, savedTokens } from '@/lib/session';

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
//
// The person is told how many unsent reports were deleted. They are counted
// before anything is deleted, and the count is kept with the move (MOVE_KEY)
// until everything is deleted. Only then does it go into the notice, with the
// new address. So a try that fails part-way neither loses the count nor
// counts twice, and a build for the old address that comes next doesn't say
// that reports it still has were deleted.

const SERVER_KEY = 'muhan.server';
const NOTICE_KEY = 'muhan.server.notice';
/** The move under way: a Move, as JSON. */
const MOVE_KEY = 'muhan.server.move';
/** A move's `from` when the data was saved before the app kept the address. */
const NO_ADDRESS = 'none';
/** How long the old dashboard gets to answer. */
const SIGN_OUT_TIMEOUT_MS = 10_000;

interface Move {
  /** The address the data was saved for, or NO_ADDRESS. */
  from: string;
  /** The unsent reports it had when the move began: the outbox, and a conflict report draft as one. */
  reports: number;
}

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
 * not start, and can call this again. The one exception is the outbox's
 * folder of photos and documents: if it can't be deleted, the start goes on,
 * and the outbox deletes those files when it loads (lib/outbox.ts).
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
    const move = await savedMove();
    if (saved === current) {
      if (move) await endMove(move);
      return 'ready';
    }

    // Before anything is deleted, so that a failed delete can't lose them:
    // the count for the notice, and the tokens for the old dashboard. A try
    // again for the same move keeps the first count.
    const from = saved ?? NO_ADDRESS;
    let reports = move?.from === from ? move.reports : null;
    if (reports === null) {
      reports = await countReports();
      const next: Move = { from, reports };
      await AsyncStorage.setItem(MOVE_KEY, JSON.stringify(next));
    }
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

    // The new address and the notice together: either both are saved, or
    // neither is and the next try saves them.
    const done: [string, string][] = [[SERVER_KEY, current]];
    if (reports > 0) done.push([NOTICE_KEY, String((await noticeCount()) + reports)]);
    await AsyncStorage.multiSet(done);
    await AsyncStorage.removeItem(MOVE_KEY).catch(() => undefined);
    return 'ready';
  } catch (error) {
    console.warn('Could not delete the data saved for another server', error);
    return 'failed';
  }
}

/** The unsent reports saved now: the outbox, and a conflict report draft as one. */
async function countReports(): Promise<number> {
  return (await countSavedOutbox()) + ((await hasSavedDraft()) ? 1 : 0);
}

async function savedMove(): Promise<Move | null> {
  const saved = await AsyncStorage.getItem(MOVE_KEY);
  try {
    const move = saved ? JSON.parse(saved) : null;
    return typeof move?.from === 'string' &&
      Number.isInteger(move.reports) &&
      move.reports >= 0
      ? { from: move.from, reports: move.reports }
      : null;
  } catch {
    return null;
  }
}

/**
 * A move left on a start for the saved address. If it was from another
 * address, it finished and only its mark was left. If it was from this one,
 * a build for another address stopped part-way and this build is for the old
 * address again: the reports that try deleted are gone, and the notice says
 * so. This waits until the mark is gone, so that they are added only once.
 *
 * That try may also have asked this dashboard to end the quiz sign-in and to
 * stop sending nearby alerts (signOutOfOldServer). So the quiz sign-in is
 * deleted too, and the alert settings are sent to the dashboard again when
 * the app opens. The reporting sign-in was never ended.
 */
async function endMove(move: Move): Promise<void> {
  if (move.from !== current) {
    await AsyncStorage.removeItem(MOVE_KEY).catch(() => undefined);
    return;
  }
  await deleteSavedQuizSession();
  await refreshSavedAlertsSoon();
  const left = await countReports();
  const gone = move.reports - left;
  if (gone > 0) {
    // With the mark set to what is left, in one write, so a try again after
    // a failure here adds nothing more.
    const rest: Move = { from: move.from, reports: left };
    await AsyncStorage.multiSet([
      [NOTICE_KEY, String((await noticeCount()) + gone)],
      [MOVE_KEY, JSON.stringify(rest)],
    ]);
  }
  await AsyncStorage.removeItem(MOVE_KEY);
}

async function noticeCount(): Promise<number> {
  const count = Number(await AsyncStorage.getItem(NOTICE_KEY));
  return Number.isInteger(count) && count > 0 ? count : 0;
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
    return await noticeCount();
  } catch {
    return 0;
  }
}

export async function dismissServerNotice(): Promise<void> {
  await AsyncStorage.removeItem(NOTICE_KEY).catch(() => undefined);
}
