import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';

import {
  Attachment,
  ConflictDraft,
  ConflictFiles,
  DocumentKind,
  DocumentSlot,
  filesToSend,
  moveUploadCache,
  sendConflictReport,
  UploadCache,
} from '@/lib/conflict';
import { ReporterError } from '@/lib/reporter';
import { Photo, sendSighting, Sighting } from '@/lib/sighting';

// Reports that could not be sent yet, kept to send once there is a
// connection: the "outbox".
//
// On Android and iOS the list is kept in the app's own storage and the
// photos and documents are copied into the app's document folder, which the
// phone doesn't clear like the cache. Both are private to the app, are
// protected by the phone's encryption, are left out of Android backups (see
// app.json), and are deleted as soon as the report is sent, when it is
// deleted, or when the reporter signs out.
//
// On the web nothing is stored, for the same reasons as the draft (see
// conflictDraft.ts): the outbox lasts while the page is open.
//
// Each report belongs to the reporter who wrote it and is only sent with
// their sign-in. A report is never sent twice: a sighting carries its own
// id and a conflict report its number, which the server uses to save it once.

const KEY = 'muhan_outbox_v1';
const FOLDER = 'outbox';
const persistent = Platform.OS !== 'web';
/** After this many server errors in a row, a report waits for the reporter. */
const MAX_SERVER_TRIES = 5;

/** Why a report is no longer sent on its own. */
export type OutboxProblem = 'invalid' | 'too_large' | 'suspended' | 'server';

/** Why the last try failed, for a report still sent on its own. */
export type OutboxWait = 'offline' | 'busy' | 'server' | 'signed_out';

/** Which errors mean "keep it and send it later", and why. */
export function waitReason(error: unknown): OutboxWait | null {
  const code = error instanceof ReporterError ? error.code : 'unknown';
  if (code === 'network') return 'offline';
  if (code === 'too_many') return 'busy';
  if (code === 'unauthorized') return 'signed_out';
  if (code === 'unknown') return 'server';
  return null;
}

interface QueuedBase {
  id: string;
  reporterId: number;
  /** When it was put in the outbox (ISO). */
  savedAt: string;
  /** Server errors so far. */
  serverErrors: number;
  /** Why the last try failed. */
  wait: OutboxWait;
  problem: OutboxProblem | null;
}

export interface QueuedSighting extends QueuedBase {
  kind: 'sighting';
  sighting: Sighting;
}

export interface QueuedConflict extends QueuedBase {
  kind: 'conflict';
  draft: ConflictDraft;
  files: ConflictFiles;
  /** Files already uploaded, as UploadCache entries. */
  uploaded: [string, Record<string, unknown>][];
}

export type OutboxItem = QueuedSighting | QueuedConflict;

export interface OutboxState {
  ready: boolean;
  items: readonly OutboxItem[];
  /** The report being sent now. */
  sendingId: string | null;
  /** Counts up each time a report is sent, so lists know to reload. */
  sentCount: number;
}

export interface SendResult {
  sent: number;
  /** Something is still waiting and should be tried again later. */
  retry: boolean;
  /** The server refused the sign-in. */
  signedOut: boolean;
  /** The account is suspended. */
  suspended: boolean;
}

let state: OutboxState = {
  ready: false,
  items: [],
  sendingId: null,
  sentCount: 0,
};
const listeners = new Set<(next: OutboxState) => void>();
let loading: Promise<void> | null = null;
let saving: Promise<void> = Promise.resolve();
let running: Promise<SendResult> | null = null;

function setState(patch: Partial<OutboxState>) {
  state = { ...state, ...patch };
  for (const listener of listeners) listener(state);
}

export function outboxState(): OutboxState {
  return state;
}

/** Calls `listener` on every change. Returns a function that stops it. */
export function subscribeOutbox(
  listener: (next: OutboxState) => void,
): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Reads the saved outbox once. */
export function loadOutbox(): Promise<void> {
  loading ??= (async () => {
    let items: OutboxItem[] = [];
    let read = true;
    if (persistent) {
      try {
        const saved = await AsyncStorage.getItem(KEY);
        const parsed = saved ? JSON.parse(saved) : null;
        if (parsed?.version === 1 && Array.isArray(parsed.items))
          items = parsed.items;
      } catch (error) {
        read = false;
        console.warn('Could not read the outbox', error);
      }
    }
    setState({ ready: true, items });
    // Only when the list was read: otherwise these may be its files.
    if (read) removeLeftoverFiles(items);
  })();
  return loading;
}

/**
 * How many reports the saved outbox holds, without loading it. Only for
 * lib/serverData.ts, which counts them before it deletes them.
 */
export async function countSavedOutbox(): Promise<number> {
  if (!persistent) return 0;
  const saved = await AsyncStorage.getItem(KEY);
  try {
    const parsed = saved ? JSON.parse(saved) : null;
    return Array.isArray(parsed?.items) ? parsed.items.length : 0;
  } catch {
    return 0; // Unreadable: nothing to tell, and deleted all the same.
  }
}

/**
 * Deletes the saved outbox and its files without loading it. Only for
 * lib/serverData.ts: it runs before the outbox is loaded, when the reports
 * belong to another server's accounts.
 */
export async function deleteSavedOutbox(): Promise<void> {
  if (!persistent) return;
  if (loading) throw new Error('The outbox is already loaded');
  await AsyncStorage.removeItem(KEY);
  // Files left behind are deleted when the outbox loads (removeLeftoverFiles),
  // as the list no longer points to them.
  try {
    const root = new Directory(Paths.document, FOLDER);
    if (root.exists) root.delete();
  } catch (error) {
    console.warn('Could not delete the outbox folder', error);
  }
}

/** Writes the outbox as it is now. Writes happen one after the other. */
function persist(): Promise<void> {
  if (!persistent) return Promise.resolve();
  const text = JSON.stringify({ version: 1, items: state.items });
  const write = saving
    .catch(() => undefined)
    .then(() => AsyncStorage.setItem(KEY, text));
  saving = write;
  return write;
}

function replaceItems(items: OutboxItem[]) {
  setState({ items });
  return persist().catch((error) =>
    console.warn('Could not save the outbox', error),
  );
}

const itemFolder = (id: string) => new Directory(Paths.document, FOLDER, id);

// A kept file is stored as "outbox-file:<id>/<name>", not its full path: on
// iOS the app's folder can move when the app is updated.
const KEPT = 'outbox-file:';

/** The real address of a file, kept in the outbox or not. */
export function fileUri(uri: string): string {
  if (!uri.startsWith(KEPT)) return uri;
  const [id, name] = uri.slice(KEPT.length).split('/');
  return new File(itemFolder(id), name).uri;
}

/** Copies a file into the report's own folder; on the web keeps it as is. */
async function keepFile(id: string, uri: string, name: string) {
  if (!persistent) return uri;
  const folder = itemFolder(id);
  folder.create({ intermediates: true, idempotent: true });
  await new File(uri).copy(new File(folder, name), { overwrite: true });
  return `${KEPT}${id}/${name}`;
}

/** The report's files with their real addresses. */
function resolveFiles(files: ConflictFiles): {
  files: ConflictFiles;
  real: Map<string, string>;
} {
  const real = new Map<string, string>();
  const resolve = <T extends { uri: string }>(file: T): T => {
    const uri = fileUri(file.uri);
    real.set(file.uri, uri);
    return { ...file, uri };
  };
  const documents: ConflictFiles['documents'] = {};
  for (const [kind, slots] of Object.entries(files.documents) as [
    DocumentKind,
    Partial<Record<DocumentSlot, Attachment>>,
  ][]) {
    documents[kind] = Object.fromEntries(
      Object.entries(slots).map(([slot, file]) => [slot, resolve(file)]),
    );
  }
  return { files: { photos: files.photos.map(resolve), documents }, real };
}

function removeFiles(id: string) {
  if (!persistent) return;
  try {
    const folder = itemFolder(id);
    if (folder.exists) folder.delete();
  } catch (error) {
    console.warn('Could not delete outbox files', error);
  }
}

/** Folders left by a report that was never saved, e.g. the app was closed. */
function removeLeftoverFiles(items: readonly OutboxItem[]) {
  if (!persistent) return;
  try {
    const root = new Directory(Paths.document, FOLDER);
    if (!root.exists) return;
    const ids = new Set(items.map((item) => item.id));
    for (const entry of root.list()) {
      if (!ids.has(entry.name)) entry.delete();
    }
  } catch (error) {
    console.warn('Could not tidy the outbox folder', error);
  }
}

async function add(item: OutboxItem) {
  if (state.items.some((other) => other.id === item.id))
    throw new Error('Already in the outbox');
  setState({ items: [...state.items, item] });
  try {
    await persist();
  } catch (error) {
    // Not saved: don't show it as kept.
    setState({ items: state.items.filter((other) => other.id !== item.id) });
    removeFiles(item.id);
    throw error;
  }
}

const safeName = (text: string) => text.replace(/[^A-Za-z0-9_-]+/g, '_');

/** Keeps a sighting that couldn't be sent. Its photos are copied first. */
export async function keepSighting(
  reporterId: number,
  sighting: Sighting,
  wait: OutboxWait,
): Promise<QueuedSighting> {
  await loadOutbox();
  const id = safeName(sighting.clientId);
  const existing = state.items.find((item) => item.id === id);
  if (existing?.kind === 'sighting') return existing;

  try {
    const photos: Photo[] = [];
    for (const [index, photo] of sighting.photos.entries()) {
      const uri = await keepFile(id, photo.uri, `photo_${index + 1}.jpg`);
      photos.push({ ...photo, uri });
    }
    const item: QueuedSighting = {
      kind: 'sighting',
      id,
      reporterId,
      savedAt: new Date().toISOString(),
      serverErrors: wait === 'server' ? 1 : 0,
      wait,
      problem: null,
      sighting: { ...sighting, photos },
    };
    await add(item);
    return item;
  } catch (error) {
    removeFiles(id);
    throw error;
  }
}

/**
 * Keeps a conflict report that couldn't be sent, with the files it will
 * send and what was already uploaded.
 */
export async function keepConflict(
  reporterId: number,
  draft: ConflictDraft,
  allFiles: ConflictFiles,
  uploaded: UploadCache,
  wait: OutboxWait,
): Promise<QueuedConflict> {
  await loadOutbox();
  const existing = state.items.find(
    (item) => item.kind === 'conflict' && item.draft.eventId === draft.eventId,
  );
  if (existing?.kind === 'conflict') return existing;

  const id = safeName(
    `c-${draft.eventId}-${Math.random().toString(36).slice(2, 8)}`,
  );
  const files = filesToSend(draft, allFiles);
  const moved = new Map<string, string>();
  try {
    const photos: Photo[] = [];
    for (const [index, photo] of files.photos.entries()) {
      const uri = await keepFile(id, photo.uri, `photo_${index + 1}.jpg`);
      moved.set(photo.uri, uri);
      photos.push({ ...photo, uri });
    }
    const documents: ConflictFiles['documents'] = {};
    for (const [kind, slots] of Object.entries(files.documents) as [
      DocumentKind,
      Partial<Record<DocumentSlot, Attachment>>,
    ][]) {
      const kept: Partial<Record<DocumentSlot, Attachment>> = {};
      for (const [slot, file] of Object.entries(slots) as [
        DocumentSlot,
        Attachment,
      ][]) {
        const extension = file.type === 'application/pdf' ? 'pdf' : 'jpg';
        const uri = await keepFile(
          id,
          file.uri,
          `${safeName(kind)}_${safeName(slot)}.${extension}`,
        );
        moved.set(file.uri, uri);
        kept[slot] = { ...file, uri };
      }
      documents[kind] = kept;
    }

    const item: QueuedConflict = {
      kind: 'conflict',
      id,
      reporterId,
      savedAt: new Date().toISOString(),
      serverErrors: wait === 'server' ? 1 : 0,
      wait,
      problem: null,
      draft,
      files: { photos, documents },
      uploaded: [...moveUploadCache(uploaded, moved)],
    };
    await add(item);
    return item;
  } catch (error) {
    removeFiles(id);
    throw error;
  }
}

/** Deletes one report from the outbox, with its files. */
export async function removeFromOutbox(id: string): Promise<void> {
  await loadOutbox();
  removeFiles(id);
  await replaceItems(state.items.filter((item) => item.id !== id));
}

/** Deletes everything a reporter left in the outbox, e.g. on signing out. */
export async function clearOutbox(reporterId: number): Promise<void> {
  await loadOutbox();
  for (const item of state.items) {
    if (item.reporterId === reporterId) removeFiles(item.id);
  }
  await replaceItems(
    state.items.filter((item) => item.reporterId !== reporterId),
  );
}

/** Lets a report that stopped be sent on its own again. */
export async function retryInOutbox(id: string): Promise<void> {
  await loadOutbox();
  await replaceItems(
    state.items.map((item) =>
      item.id === id ? { ...item, problem: null, serverErrors: 0 } : item,
    ),
  );
}

function update(id: string, patch: Partial<OutboxItem>) {
  return replaceItems(
    state.items.map((item) =>
      item.id === id ? ({ ...item, ...patch } as OutboxItem) : item,
    ),
  );
}

async function sendItem(
  item: OutboxItem,
  headers: Record<string, string>,
): Promise<void> {
  if (item.kind === 'sighting') {
    const photos = item.sighting.photos.map((photo) => ({
      ...photo,
      uri: fileUri(photo.uri),
    }));
    await sendSighting({ ...item.sighting, photos }, headers);
    return;
  }
  const { files, real } = resolveFiles(item.files);
  const cache = moveUploadCache(new Map(item.uploaded), real);
  try {
    await sendConflictReport(item.draft, files, headers, undefined, cache);
  } catch (error) {
    // Keep what was uploaded, so the next try doesn't send it again.
    if (cache.size !== item.uploaded.length) {
      const kept = new Map([...real].map(([stored, uri]) => [uri, stored]));
      await update(item.id, { uploaded: [...moveUploadCache(cache, kept)] });
    }
    throw error;
  }
}

async function sendAll(
  reporterId: number,
  headers: () => Record<string, string>,
): Promise<SendResult> {
  await loadOutbox();
  const result: SendResult = {
    sent: 0,
    retry: false,
    signedOut: false,
    suspended: false,
  };
  const waiting = state.items.filter(
    (item) => item.reporterId === reporterId && !item.problem,
  );

  for (const item of waiting) {
    // Deleted while an earlier one was sending.
    if (!state.items.some((other) => other.id === item.id)) continue;
    setState({ sendingId: item.id });
    try {
      await sendItem(item, headers());
      removeFiles(item.id);
      setState({ sentCount: state.sentCount + 1 });
      await replaceItems(state.items.filter((other) => other.id !== item.id));
      result.sent += 1;
    } catch (error) {
      const code = error instanceof ReporterError ? error.code : 'unknown';
      if (code === 'network' || code === 'too_many') {
        // Offline, or asked to wait: the rest would fail the same way.
        await update(item.id, {
          wait: code === 'network' ? 'offline' : 'busy',
        });
        result.retry = true;
        break;
      }
      if (code === 'unauthorized') {
        await update(item.id, { wait: 'signed_out' });
        result.signedOut = true;
        break;
      }
      if (code === 'suspended') {
        await update(item.id, { problem: 'suspended' });
        result.suspended = true;
        break;
      }
      if (code === 'invalid' || code === 'too_large') {
        await update(item.id, { problem: code });
        continue;
      }
      // A server error: try again later, and stop after a few.
      const serverErrors = item.serverErrors + 1;
      const stop = serverErrors >= MAX_SERVER_TRIES;
      await update(item.id, {
        serverErrors,
        wait: 'server',
        problem: stop ? 'server' : null,
      });
      if (!stop) result.retry = true;
    } finally {
      setState({ sendingId: null });
    }
  }
  return result;
}

/** Sends a reporter's waiting reports, oldest first. One run at a time. */
export function sendOutbox(
  reporterId: number,
  headers: () => Record<string, string>,
): Promise<SendResult> {
  running ??= sendAll(reporterId, headers).finally(() => {
    running = null;
  });
  return running;
}
