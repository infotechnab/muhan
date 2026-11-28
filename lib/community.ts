import { Platform } from 'react-native';

import {
  Park,
  PROFILE_ROLES,
  ProfileProblem,
  ProfileRole,
  textProblem,
} from '@/lib/profile';
import { request, ReporterError } from '@/lib/reporter';
import { Photo } from '@/lib/sighting';

// Community posts: tips, questions and "What is this?" photos, and answers
// to them, against the dashboard's /api/v1/community endpoints.
//
// Anyone can read what is published. Posting needs the phone sign-in and a
// public profile (so the person said they are 16 or older), and people
// appear by that profile only. A person's first posts, and anything that
// names an animal poachers look for, wait for park staff to check them.

export const POST_KINDS = ['tip', 'question', 'identify'] as const;
export type PostKind = (typeof POST_KINDS)[number];

export const REPORT_REASONS = [
  'spam',
  'rude',
  'unsafe',
  'location',
  'other',
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export const MAX_TITLE = 120;
export const MAX_BODY = 2000;
export const MAX_ANSWER = 1000;
export const MAX_NOTE = 300;

/** pending: waiting for staff. hidden: after reports. removed: by staff. */
export type PostStatus = 'pending' | 'published' | 'hidden' | 'removed';
/** Why it waits: one of the person's first posts, or a sensitive animal. */
export type HeldFor = 'new_member' | 'sensitive' | 'reports';

export interface Author {
  /** Their public profile. */
  id: number;
  displayName: string;
  role: ProfileRole | null;
  /** A guide or researcher park staff checked. */
  verified: boolean;
}

export interface Post {
  id: number;
  kind: PostKind;
  title: string;
  body: string;
  park: Park | null;
  photoUrl: string | null;
  author: Author | null;
  /** Published answers. */
  answers: number;
  publishedAt: string | null;
}

export interface Answer {
  id: number;
  body: string;
  author: Author | null;
  /** Chosen by the person who asked. */
  accepted: boolean;
  /** Trusted members who marked it helpful. */
  helpful: number;
  publishedAt: string | null;
}

/** What the signed-in reader can do on a post. */
export interface Viewer {
  isAuthor: boolean;
  canAnswer: boolean;
  canMarkHelpful: boolean;
  ownAnswers: number[];
  markedHelpful: number[];
  reported: number[];
}

/** A post or answer of the signed-in person, as they see it. */
export interface OwnItem {
  id: number;
  /** For an answer: the post it answers. */
  parent: { id: number; kind: PostKind | null; title: string } | null;
  kind: PostKind | null;
  title: string;
  body: string;
  photoUrl: string | null;
  status: PostStatus;
  heldFor: HeldFor | null;
  removedReason: string | null;
  sentAt: string | null;
}

export type CommunityErrorCode =
  /** They need a public profile to post. */
  | 'profile_needed'
  | 'suspended'
  /** The most posts, answers or reports for today. */
  | 'daily_limit'
  /** Only trusted members can mark answers helpful. */
  | 'not_trusted'
  | 'invalid'
  | 'too_many'
  | 'unauthorized'
  | 'not_found'
  | 'network'
  | 'unknown';

export class CommunityError extends Error {
  constructor(
    public code: CommunityErrorCode,
    /** For "invalid": the fields the server marked as wrong. */
    public fields: string[] = [],
  ) {
    super(code);
    this.name = 'CommunityError';
  }
}

const SERVER_CODES: Record<string, CommunityErrorCode> = {
  profile_needed: 'profile_needed',
  suspended: 'suspended',
  daily_limit: 'daily_limit',
  not_trusted: 'not_trusted',
};

function toCommunityError(error: unknown): CommunityError {
  if (error instanceof CommunityError) return error;
  if (!(error instanceof ReporterError)) return new CommunityError('unknown');
  const known = error.serverCode ? SERVER_CODES[error.serverCode] : undefined;
  if (known) return new CommunityError(known);
  switch (error.code) {
    case 'invalid':
      return new CommunityError('invalid', error.fields);
    case 'too_many':
    case 'unauthorized':
    case 'not_found':
    case 'network':
    case 'suspended':
      return new CommunityError(error.code);
    default:
      return new CommunityError('unknown');
  }
}

/** A call to /api/v1/community, with its errors as CommunityError. */
async function call(path: string, init: RequestInit): Promise<any> {
  try {
    return await request(`community/${path}`, init);
  } catch (error) {
    throw toCommunityError(error);
  }
}

const text = (value: unknown) => (typeof value === 'string' ? value : '');
const textOrNull = (value: unknown) =>
  typeof value === 'string' && value ? value : null;
const id = (value: unknown) => {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : null;
};
const count = (value: unknown) =>
  typeof value === 'number' && Number.isFinite(value) && value > 0
    ? Math.floor(value)
    : 0;
const ids = (value: unknown) =>
  Array.isArray(value)
    ? value.map(id).filter((item): item is number => item !== null)
    : [];
const isKind = (value: unknown): value is PostKind =>
  (POST_KINDS as readonly unknown[]).includes(value);
const isRole = (value: unknown): value is ProfileRole =>
  (PROFILE_ROLES as readonly unknown[]).includes(value);
const STATUSES: readonly PostStatus[] = [
  'pending',
  'published',
  'hidden',
  'removed',
];
const HELD: readonly HeldFor[] = ['new_member', 'sensitive', 'reports'];
/** A photo address from the dashboard, or null. */
const photoUrl = (value: unknown) => {
  const url = textOrNull(value);
  return url && /^https?:\/\//i.test(url) ? url : null;
};

function toAuthor(raw: any): Author | null {
  const profileId = id(raw?.id);
  if (profileId === null) return null;
  return {
    id: profileId,
    displayName: text(raw.display_name),
    role: isRole(raw.role) ? raw.role : null,
    verified: raw.verified === true,
  };
}

function toPark(raw: any): Park | null {
  const parkId = id(raw?.id);
  if (parkId === null) return null;
  return { id: parkId, nameEn: text(raw.name_en), nameNe: text(raw.name_ne) };
}

function toPost(raw: any): Post | null {
  const postId = id(raw?.id);
  if (postId === null || !isKind(raw.kind)) return null;
  return {
    id: postId,
    kind: raw.kind,
    title: text(raw.title),
    body: text(raw.body),
    park: toPark(raw.park),
    photoUrl: photoUrl(raw.photo_url),
    author: toAuthor(raw.author),
    answers: count(raw.answers),
    publishedAt: textOrNull(raw.published_at),
  };
}

function toAnswer(raw: any): Answer | null {
  const answerId = id(raw?.id);
  if (answerId === null) return null;
  return {
    id: answerId,
    body: text(raw.body),
    author: toAuthor(raw.author),
    accepted: raw.accepted === true,
    helpful: count(raw.helpful),
    publishedAt: textOrNull(raw.published_at),
  };
}

function toViewer(raw: any): Viewer | null {
  if (!raw || typeof raw !== 'object') return null;
  return {
    isAuthor: raw.is_author === true,
    canAnswer: raw.can_answer === true,
    canMarkHelpful: raw.can_mark_helpful === true,
    ownAnswers: ids(raw.own_answers),
    markedHelpful: ids(raw.marked_helpful),
    reported: ids(raw.reported),
  };
}

function toOwn(raw: any): OwnItem | null {
  const itemId = id(raw?.id);
  const status = STATUSES.find((item) => item === raw?.status);
  if (itemId === null || !status) return null;
  const parentId = id(raw.parent?.id);
  return {
    id: itemId,
    parent:
      parentId !== null
        ? {
            id: parentId,
            kind: isKind(raw.parent.kind) ? raw.parent.kind : null,
            title: text(raw.parent.title),
          }
        : null,
    kind: isKind(raw.kind) ? raw.kind : null,
    title: text(raw.title),
    body: text(raw.body),
    photoUrl: photoUrl(raw.photo_url),
    status,
    heldFor: HELD.find((item) => item === raw.held_for) ?? null,
    removedReason: textOrNull(raw.removed_reason),
    sentAt: textOrNull(raw.sent_at),
  };
}

const list = <T>(value: unknown, map: (raw: any) => T | null): T[] =>
  Array.isArray(value)
    ? value.map(map).filter((item): item is T => item !== null)
    : [];

export interface PostFilters {
  kind: PostKind | null;
  park: number | null;
}

/** One page of published posts, newest first. */
export async function listPosts(
  filters: PostFilters,
  page = 1,
): Promise<{ posts: Post[]; hasMore: boolean }> {
  const query = [
    filters.kind ? `kind=${filters.kind}` : null,
    filters.park ? `park=${filters.park}` : null,
    `page=${page}`,
  ]
    .filter(Boolean)
    .join('&');
  const body = await call(`posts?${query}`, { method: 'GET' });
  return { posts: list(body?.posts, toPost), hasMore: body?.has_more === true };
}

/**
 * A post and its answers, or null if it can't be seen (any more). With the
 * reporter's headers, also what they can do on it.
 */
export async function getPost(
  postId: number,
  headers?: Record<string, string>,
): Promise<{ post: Post; answers: Answer[]; viewer: Viewer | null } | null> {
  let body: any;
  try {
    body = await call(`posts/${postId}`, { method: 'GET', headers });
  } catch (error) {
    if (error instanceof CommunityError && error.code === 'not_found')
      return null;
    throw error;
  }
  const post = toPost(body?.post);
  if (!post) return null;
  return {
    post,
    answers: list(body?.answers, toAnswer),
    viewer: toViewer(body?.viewer),
  };
}

export interface PostFields {
  kind: PostKind;
  title: string;
  body: string;
  park: number | null;
  photo: Photo | null;
}

export type PostField = 'title' | 'body' | 'photo';
export type PostProblem =
  | ProfileProblem
  | 'title_length'
  | 'photo_needed'
  | 'answer_length';

/** Line breaks as \n and tabs as spaces, as the server takes them. */
export const cleanText = (value: string) =>
  value.replace(/\r\n?/g, '\n').replace(/\t/g, ' ').trim();

/** The server's rules, so mistakes show before sending. */
export function checkPost(
  fields: PostFields,
): Partial<Record<PostField, PostProblem>> {
  const problems: Partial<Record<PostField, PostProblem>> = {};
  const title = fields.title.trim();
  if (title.length < 3 || title.length > MAX_TITLE)
    problems.title = 'title_length';
  else {
    const problem = textProblem(title, false);
    if (problem) problems.title = problem;
  }
  const body = cleanText(fields.body);
  if (body) {
    const problem = textProblem(body, true);
    if (problem) problems.body = problem;
  }
  if (fields.kind === 'identify' && !fields.photo)
    problems.photo = 'photo_needed';
  return problems;
}

export function checkAnswer(body: string): PostProblem | null {
  const answer = cleanText(body);
  if (answer.length < 2 || answer.length > MAX_ANSWER) return 'answer_length';
  return textProblem(answer, true);
}

async function appendPhoto(form: FormData, photo: Photo) {
  if (Platform.OS === 'web') {
    const blob = await (await fetch(photo.uri)).blob();
    form.append('photo', blob, 'photo.jpg');
  } else {
    // React Native's FormData takes a file as {uri, name, type}.
    form.append('photo', {
      uri: photo.uri,
      name: 'photo.jpg',
      type: 'image/jpeg',
    } as unknown as Blob);
  }
}

/** Sends a post. It shows at once, or after staff checked it (status). */
export async function createPost(
  fields: PostFields,
  headers: Record<string, string>,
): Promise<OwnItem> {
  const form = new FormData();
  form.append('kind', fields.kind);
  form.append('title', fields.title.trim());
  const body = cleanText(fields.body);
  if (body) form.append('body', body);
  if (fields.park) form.append('park_id', String(fields.park));
  if (fields.photo) await appendPhoto(form, fields.photo);
  // No Content-Type: fetch adds the multipart boundary itself.
  const answer = await call('posts', { method: 'POST', headers, body: form });
  const saved = toOwn(answer?.post);
  if (!saved) throw new CommunityError('unknown');
  return saved;
}

export async function sendAnswer(
  postId: number,
  body: string,
  headers: Record<string, string>,
): Promise<OwnItem> {
  const answer = await call(`posts/${postId}/answers`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ body: cleanText(body) }),
  });
  const saved = toOwn(answer?.answer);
  if (!saved) throw new CommunityError('unknown');
  return saved;
}

/** The signed-in person's posts and answers, newest first. */
export async function listMine(
  headers: Record<string, string>,
  page = 1,
): Promise<{ items: OwnItem[]; hasMore: boolean }> {
  const body = await call(`mine?page=${page}`, { method: 'GET', headers });
  return { items: list(body?.items, toOwn), hasMore: body?.has_more === true };
}

/** Deletes their own post (with its answers and photo) or answer. */
export async function deleteItem(
  itemId: number,
  headers: Record<string, string>,
): Promise<void> {
  await call(`posts/${itemId}`, { method: 'DELETE', headers });
}

/** Reports a post or an answer to park staff. */
export async function reportItem(
  itemId: number,
  reason: ReportReason,
  note: string,
  headers: Record<string, string>,
): Promise<void> {
  const cleaned = cleanText(note).slice(0, MAX_NOTE);
  await call(`posts/${itemId}/report`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ reason, note: cleaned || null }),
  });
}

/** Marks an answer helpful, or takes the mark back. Returns the new count. */
export async function setHelpful(
  answerId: number,
  helpful: boolean,
  headers: Record<string, string>,
): Promise<number> {
  const body = await call(`answers/${answerId}/helpful`, {
    method: helpful ? 'POST' : 'DELETE',
    headers,
  });
  return count(body?.helpful);
}

/** The asker chooses the answer that answered them, or takes it back. */
export async function setAccepted(
  answerId: number,
  accepted: boolean,
  headers: Record<string, string>,
): Promise<void> {
  await call(`answers/${answerId}/accept`, {
    method: accepted ? 'POST' : 'DELETE',
    headers,
  });
}
