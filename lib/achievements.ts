import { request, ReporterError } from '@/lib/reporter';

// Levels and badges, from GET achievements on the dashboard. A level needs
// learning (quizzes passed on the linked quiz account) and sightings park
// staff verified, so neither alone is enough.

export const LEVELS = ['visitor', 'explorer', 'tracker', 'guardian'] as const;
export type Level = (typeof LEVELS)[number];

export const BADGES = [
  'profile_complete',
  'jungle_ready',
  'first_sighting',
  'species_25',
  'helpful_10',
  'identify_10',
] as const;
export type BadgeKey = (typeof BADGES)[number];

export type NeedKey = 'quiz_days' | 'verified_sightings' | 'species';
const NEEDS: readonly string[] = ['quiz_days', 'verified_sightings', 'species'];

export interface Need {
  key: NeedKey;
  have: number;
  need: number;
}

export interface Badge {
  key: BadgeKey;
  earned: boolean;
  /** How far along, for badges that count something. */
  progress: { have: number; need: number } | null;
}

export interface Achievements {
  level: Level;
  /** Null at the top level. */
  next: { level: Level; needs: Need[] } | null;
  badges: Badge[];
  /** The quiz account (Google sign-in) whose quizzes count. */
  quiz: {
    linked: boolean;
    name: string | null;
    /** The score a quiz game needs to count as passed. */
    passPercent: number | null;
  };
}

export const isLevel = (value: unknown): value is Level =>
  (LEVELS as readonly unknown[]).includes(value);
const isBadge = (value: unknown): value is BadgeKey =>
  (BADGES as readonly unknown[]).includes(value);

/** A whole number of 0 or more, whatever the server sent. */
const count = (value: unknown) =>
  typeof value === 'number' && Number.isFinite(value) && value > 0
    ? Math.floor(value)
    : 0;

function toNeed(raw: any): Need | null {
  if (!NEEDS.includes(raw?.key)) return null;
  return { key: raw.key, have: count(raw.have), need: count(raw.need) };
}

function toBadge(raw: any): Badge | null {
  if (!isBadge(raw?.key)) return null;
  return {
    key: raw.key,
    earned: raw.earned === true,
    progress:
      typeof raw.need === 'number'
        ? { have: count(raw.have), need: count(raw.need) }
        : null,
  };
}

/** Only the known values; a newer server may send more. */
function only<T>(list: unknown, parse: (raw: any) => T | null): T[] {
  return Array.isArray(list)
    ? list.map(parse).filter((item): item is T => item !== null)
    : [];
}

/** The earned badges a public profile lists, in the app's order. */
export function earnedBadges(list: unknown): BadgeKey[] {
  if (!Array.isArray(list)) return [];
  return BADGES.filter((badge) => list.includes(badge));
}

/**
 * This person's level and badges, or null while the dashboard doesn't have
 * them yet (an older server).
 */
export async function fetchAchievements(
  headers: Record<string, string>,
  signal?: AbortSignal,
): Promise<Achievements | null> {
  let body: any;
  try {
    body = await request('achievements', { method: 'GET', headers, signal });
  } catch (error) {
    if (error instanceof ReporterError && error.code === 'not_found')
      return null;
    throw error;
  }
  const raw = body?.achievements;
  if (!raw || typeof raw !== 'object' || !isLevel(raw.level)) return null;
  return {
    level: raw.level,
    next:
      raw.next && isLevel(raw.next.level)
        ? { level: raw.next.level, needs: only(raw.next.needs, toNeed) }
        : null,
    badges: only(raw.badges, toBadge),
    quiz: {
      linked: raw.quiz?.linked === true,
      name:
        typeof raw.quiz?.name === 'string' && raw.quiz.name
          ? raw.quiz.name
          : null,
      passPercent: count(raw.quiz?.pass_percent) || null,
    },
  };
}

/**
 * Links the quiz account to the reporting account, so quizzes count. The
 * quiz sign-in asks for a one-time code and the reporting sign-in sends it
 * back, so the two accounts must both be signed in here.
 */
export async function linkQuizAccount(
  quizHeaders: Record<string, string>,
  reporterHeaders: Record<string, string>,
): Promise<void> {
  let issued: any;
  try {
    issued = await request('quiz/link-code', {
      method: 'POST',
      headers: quizHeaders,
    });
  } catch (error) {
    // The quiz sign-in, not the reporting one, needs doing again.
    if (error instanceof ReporterError && error.code === 'unauthorized')
      throw new ReporterError('expired', 'The quiz sign-in has expired.');
    throw error;
  }
  const code = typeof issued?.code === 'string' ? issued.code : '';
  if (!code) throw new ReporterError('unknown', 'No link code');
  await request('quiz-link', {
    method: 'POST',
    headers: reporterHeaders,
    body: JSON.stringify({ code }),
  });
}

/** Quizzes stop counting towards the level. */
export async function unlinkQuizAccount(
  reporterHeaders: Record<string, string>,
): Promise<void> {
  await request('quiz-link', { method: 'DELETE', headers: reporterHeaders });
}
