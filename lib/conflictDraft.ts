import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import type { ConflictDraft } from '@/lib/conflict';

// A conflict report being written. On Android and iOS it is kept in the
// app's own storage, so it survives the app being closed (Android can close
// it while the camera is open). Photos and documents aren't kept: they are
// files in the app's cache, which the phone may clear.
//
// On the web nothing is stored: the report has names and ages of victims,
// and browser storage can be read by any script on the page and stays on
// shared computers. The draft lasts until the page is reloaded.
//
// Only one draft is kept, for the reporter who wrote it, and it is deleted
// when they sign out.

const KEY = 'muhan_conflict_draft_v1';
const persistent = Platform.OS !== 'web';
let inMemory: ConflictDraft | null = null;

export async function loadDraft(
  reporterId: number,
): Promise<ConflictDraft | null> {
  let draft = inMemory;
  if (!draft && persistent) {
    try {
      const saved = await AsyncStorage.getItem(KEY);
      draft = saved ? (JSON.parse(saved) as ConflictDraft) : null;
    } catch {
      draft = null;
    }
  }
  if (!draft || draft.version !== 1 || draft.reporterId !== reporterId)
    return null;
  inMemory = draft;
  return draft;
}

export async function saveDraft(draft: ConflictDraft): Promise<void> {
  inMemory = draft;
  if (!persistent) return;
  await AsyncStorage.setItem(KEY, JSON.stringify(draft));
}

export async function clearDraft(): Promise<void> {
  inMemory = null;
  if (!persistent) return;
  await AsyncStorage.removeItem(KEY);
}

/** Whether a draft is saved, without loading it. Only for lib/serverData.ts. */
export async function hasSavedDraft(): Promise<boolean> {
  if (!persistent) return false;
  return (await AsyncStorage.getItem(KEY)) !== null;
}

/** Deletes the saved draft without loading it. Only for lib/serverData.ts. */
export async function deleteSavedDraft(): Promise<void> {
  inMemory = null;
  if (!persistent) return;
  await AsyncStorage.removeItem(KEY);
}
