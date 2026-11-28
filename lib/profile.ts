import { Platform } from 'react-native';

import { BadgeKey, earnedBadges, isLevel, Level } from '@/lib/achievements';
import type { Attachment } from '@/lib/conflict';
import { request, ReporterError } from '@/lib/reporter';

// Public profiles: a reporter's own profile, the public list of guides,
// researchers and local people, and licence checks for guides and
// researchers, against the dashboard's /api/v1/profile(s) endpoints.
//
// Other people only ever see a profile's public part: never the real name
// or account behind it. A guide whose licence staff checked can choose to
// show the number they sign in with (checked by SMS), and no other number.

export const PROFILE_ROLES = [
  'visitor',
  'local',
  'nature_guide',
  'tour_guide',
  'researcher',
  'student',
] as const;
export type ProfileRole = (typeof PROFILE_ROLES)[number];

/** Roles that staff check, with a licence or a letter. */
export const CHECKED_ROLES: readonly ProfileRole[] = [
  'nature_guide',
  'tour_guide',
  'researcher',
];
/** Roles that can show a phone number, once checked. */
export const CONTACT_ROLES: readonly ProfileRole[] = [
  'nature_guide',
  'tour_guide',
];

export const PROFILE_LANGUAGES = [
  'ne',
  'en',
  'hi',
  'thr',
  'mai',
  'bho',
  'new',
  'zh',
  'ja',
  'ko',
  'de',
  'fr',
  'es',
] as const;
export type ProfileLanguage = (typeof PROFILE_LANGUAGES)[number];

export const MAX_NAME = 40;
export const MAX_BIO = 300;
export const MAX_PARKS = 5;
export const MAX_LANGUAGES = 6;

export interface Park {
  id: number;
  nameEn: string;
  nameNe: string;
}

/** What the public list shows. */
export interface PublicProfile {
  id: number;
  displayName: string;
  role: ProfileRole;
  /** Staff checked a licence or letter for this role, and it hasn't expired. */
  verified: boolean;
  languages: ProfileLanguage[];
  parks: Park[];
}

/** What a public profile's own page shows. */
export interface PublicProfileDetail extends PublicProfile {
  bio: string | null;
  /** The date the check runs out (YYYY-MM-DD), when verified. */
  verifiedUntil: string | null;
  /** YYYY-MM. */
  memberSince: string | null;
  /** Only for a verified guide who chose to show their number. */
  contact: { phone: string; whatsapp: boolean } | null;
  /** Sightings park staff verified, and how many species they were. */
  contributions: Contributions | null;
  /** Null from a server without levels yet. */
  level: Level | null;
  badges: BadgeKey[];
}

export interface Contributions {
  verifiedSightings: number;
  species: number;
}

export type CheckStatus = 'pending' | 'approved' | 'rejected';

export interface Check {
  role: ProfileRole;
  status: CheckStatus;
  /** When an approved check runs out (YYYY-MM-DD). */
  expiresOn: string | null;
  rejectionReason: string | null;
  sentAt: string | null;
}

/** The owner's view of their profile. */
export interface OwnProfile extends PublicProfileDetail {
  isPublic: boolean;
  /** They said they are 16 or older. */
  adultConfirmed: boolean;
  showPhone: boolean;
  phoneOnWhatsapp: boolean;
  /** The number a verified guide can show: the one they sign in with. */
  phone: string | null;
  /** Hidden by staff. */
  hidden: boolean;
  /** The latest licence or letter check, if any. */
  check: Check | null;
}

export interface ProfileFields {
  displayName: string;
  role: ProfileRole;
  bio: string;
  languages: ProfileLanguage[];
  parks: number[];
  isPublic: boolean;
  adultConfirmed: boolean;
  showPhone: boolean;
  phoneOnWhatsapp: boolean;
}

const text = (value: unknown) => (typeof value === 'string' ? value : '');
const textOrNull = (value: unknown) =>
  typeof value === 'string' && value ? value : null;
const isRole = (value: unknown): value is ProfileRole =>
  (PROFILE_ROLES as readonly unknown[]).includes(value);
const isLanguage = (value: unknown): value is ProfileLanguage =>
  (PROFILE_LANGUAGES as readonly unknown[]).includes(value);
const isCheckStatus = (value: unknown): value is CheckStatus =>
  value === 'pending' || value === 'approved' || value === 'rejected';

function toPark(raw: any): Park | null {
  const id = Number(raw?.id);
  if (!Number.isInteger(id) || id <= 0) return null;
  return { id, nameEn: text(raw?.name_en), nameNe: text(raw?.name_ne) };
}

function toPublic(raw: any): PublicProfile | null {
  const id = Number(raw?.id);
  if (!Number.isInteger(id) || id <= 0 || !isRole(raw?.role)) return null;
  return {
    id,
    displayName: text(raw.display_name),
    role: raw.role,
    verified: raw.verified === true,
    languages: Array.isArray(raw.languages)
      ? raw.languages.filter(isLanguage)
      : [],
    parks: Array.isArray(raw.parks)
      ? raw.parks.map(toPark).filter((park: Park | null) => park !== null)
      : [],
  };
}

/** A whole number of 0 or more, whatever the server sent. */
const count = (value: unknown) =>
  typeof value === 'number' && Number.isFinite(value) && value > 0
    ? Math.floor(value)
    : 0;

function toContributions(raw: any): Contributions | null {
  if (!raw || typeof raw !== 'object') return null;
  return {
    verifiedSightings: count(raw.verified_sightings),
    species: count(raw.species),
  };
}

function toDetail(raw: any): PublicProfileDetail | null {
  const profile = toPublic(raw);
  if (!profile) return null;
  const phone = textOrNull(raw.contact?.phone);
  return {
    ...profile,
    bio: textOrNull(raw.bio),
    verifiedUntil: textOrNull(raw.verified_until),
    memberSince: textOrNull(raw.member_since),
    contact: phone ? { phone, whatsapp: raw.contact?.whatsapp === true } : null,
    contributions: toContributions(raw.contributions),
    level: isLevel(raw.level) ? raw.level : null,
    badges: earnedBadges(raw.badges),
  };
}

function toCheck(raw: any): Check | null {
  if (!isRole(raw?.role) || !isCheckStatus(raw?.status)) return null;
  return {
    role: raw.role,
    status: raw.status,
    expiresOn: textOrNull(raw.expires_on),
    rejectionReason: textOrNull(raw.rejection_reason),
    sentAt: textOrNull(raw.sent_at),
  };
}

function toOwn(raw: any): OwnProfile | null {
  const profile = toDetail(raw);
  if (!profile) return null;
  return {
    ...profile,
    isPublic: raw.is_public === true,
    adultConfirmed: raw.adult_confirmed === true,
    showPhone: raw.show_phone === true,
    phoneOnWhatsapp: raw.phone_on_whatsapp === true,
    phone: textOrNull(raw.phone),
    hidden: raw.hidden === true,
    check: raw.verification ? toCheck(raw.verification) : null,
  };
}

/** A park's name in the language shown. */
export function parkName(park: Park, language: string): string {
  return (language === 'ne' ? park.nameNe : park.nameEn) || park.nameEn;
}

/** The form's starting values, from the saved profile if there is one. */
export function profileFields(profile: OwnProfile | null): ProfileFields {
  return {
    displayName: profile?.displayName ?? '',
    role: profile?.role ?? 'visitor',
    bio: profile?.bio ?? '',
    languages: profile?.languages ?? [],
    parks: profile?.parks.map((park) => park.id) ?? [],
    isPublic: profile?.isPublic ?? false,
    adultConfirmed: profile?.adultConfirmed ?? false,
    showPhone: profile?.showPhone ?? false,
    phoneOnWhatsapp: profile?.phoneOnWhatsapp ?? false,
  };
}

export type ProfileField = 'displayName' | 'bio' | 'adultConfirmed';
export type ProfileProblem =
  | 'name_length'
  | 'links'
  | 'phone_numbers'
  | 'characters'
  | 'adult'
  /** The server refused it, for a reason the app doesn't check. */
  | 'invalid';

// The same rules as the server, so mistakes show before sending.
const LINKS = /(https?:\/\/|www\.|\.(com|net|org|np)\b)/i;
/** Seven or more digits in a row, in Latin or Devanagari digits. */
const PHONE_NUMBERS = /([0-9०-९][\s.-]?){7,}/;
/** HTML brackets, control characters and right-to-left overrides. */
const BAD_CHARACTERS = /[<>\u0000-\u0009\u000B-\u001F\u007F-\u009F‪-‮⁦-⁩-]/;

/** Line breaks as \n and tabs as spaces, as the server takes them. */
export const cleanBio = (bio: string) =>
  bio.replace(/\r\n?/g, '\n').replace(/\t/g, ' ').trim();

export function textProblem(
  value: string,
  lines: boolean,
): ProfileProblem | null {
  if (LINKS.test(value)) return 'links';
  if (PHONE_NUMBERS.test(value)) return 'phone_numbers';
  if (BAD_CHARACTERS.test(value) || (!lines && value.includes('\n')))
    return 'characters';
  return null;
}

export function checkProfile(
  fields: ProfileFields,
): Partial<Record<ProfileField, ProfileProblem>> {
  const problems: Partial<Record<ProfileField, ProfileProblem>> = {};
  const name = fields.displayName.trim();
  if (name.length < 2 || name.length > MAX_NAME)
    problems.displayName = 'name_length';
  else {
    const problem = textProblem(name, false);
    if (problem) problems.displayName = problem;
  }
  const bioProblem = textProblem(cleanBio(fields.bio), true);
  if (bioProblem) problems.bio = bioProblem;
  if (fields.isPublic && !fields.adultConfirmed)
    problems.adultConfirmed = 'adult';
  return problems;
}

/** The server's names for the form's fields, for its "invalid" answers. */
export const SERVER_FIELDS: Record<string, ProfileField> = {
  display_name: 'displayName',
  bio: 'bio',
  adult_confirmed: 'adultConfirmed',
};

let parksCache: Promise<Park[]> | null = null;

/** The parks to choose from. Loaded once while the app is open. */
export function listParks(): Promise<Park[]> {
  parksCache ??= request('parks', { method: 'GET' })
    .then((body) =>
      Array.isArray(body?.parks)
        ? body.parks.map(toPark).filter((park: Park | null) => park !== null)
        : [],
    )
    .catch((error) => {
      parksCache = null;
      throw error;
    });
  return parksCache;
}

export interface ProfileFilters {
  role: ProfileRole | null;
  park: number | null;
  verifiedOnly: boolean;
}

/** One page of public profiles, verified ones first. */
export async function listProfiles(
  filters: ProfileFilters,
  page = 1,
): Promise<{ profiles: PublicProfile[]; hasMore: boolean }> {
  const query = [
    filters.role ? `role=${encodeURIComponent(filters.role)}` : null,
    filters.park ? `park=${filters.park}` : null,
    filters.verifiedOnly ? 'verified=1' : null,
    `page=${page}`,
  ]
    .filter(Boolean)
    .join('&');
  const body = await request(`profiles?${query}`, { method: 'GET' });
  return {
    profiles: Array.isArray(body?.profiles)
      ? body.profiles
          .map(toPublic)
          .filter((profile: PublicProfile | null) => profile !== null)
      : [],
    hasMore: body?.has_more === true,
  };
}

/** A public profile, or null if it isn't public (any more). */
/** What a signed-in reporter has to do with a profile they look at. */
export interface ProfileViewer {
  isSelf: boolean;
  reported: boolean;
}

export interface ProfileView {
  profile: PublicProfileDetail;
  /** Only with the reporting sign-in. */
  viewer: ProfileViewer | null;
}

/**
 * A public profile, or null if it isn't public. With the reporting sign-in's
 * headers, it also says whether it is the reporter's own and whether they
 * reported it.
 */
export async function getProfile(
  id: number,
  headers?: Record<string, string>,
): Promise<ProfileView | null> {
  try {
    const body = await request(`profiles/${id}`, { method: 'GET', headers });
    const profile = toDetail(body?.profile);
    if (!profile) return null;
    const viewer =
      body?.viewer && typeof body.viewer === 'object'
        ? {
            isSelf: body.viewer.is_self === true,
            reported: body.viewer.reported === true,
          }
        : null;
    return { profile, viewer };
  } catch (error) {
    if (error instanceof ReporterError && error.code === 'not_found')
      return null;
    throw error;
  }
}

/** Why someone can report a profile, as the dashboard takes them. */
export const PROFILE_REPORT_REASONS = [
  'fake',
  'rude',
  'unsafe',
  'spam',
  'other',
] as const;
export type ProfileReportReason = (typeof PROFILE_REPORT_REASONS)[number];
export const MAX_REPORT_NOTE = 300;

/** Reports someone else's public profile to park staff. */
export async function reportProfile(
  id: number,
  reason: ProfileReportReason,
  note: string,
  headers: Record<string, string>,
): Promise<void> {
  const cleaned = cleanBio(note).slice(0, MAX_REPORT_NOTE);
  await request(`profiles/${id}/report`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ reason, note: cleaned || null }),
  });
}

/** The signed-in reporter's profile, or null if they haven't made one. */
export async function getMyProfile(
  headers: Record<string, string>,
): Promise<OwnProfile | null> {
  const body = await request('profile', { method: 'GET', headers });
  return body?.profile ? toOwn(body.profile) : null;
}

export async function saveProfile(
  fields: ProfileFields,
  headers: Record<string, string>,
): Promise<OwnProfile> {
  const contact = CONTACT_ROLES.includes(fields.role) && fields.showPhone;
  const body = await request('profile', {
    method: 'PUT',
    headers,
    body: JSON.stringify({
      display_name: fields.displayName.trim(),
      role: fields.role,
      bio: cleanBio(fields.bio) || null,
      languages: fields.languages,
      parks: fields.parks,
      is_public: fields.isPublic,
      adult_confirmed: fields.adultConfirmed,
      show_phone: contact,
      phone_on_whatsapp: contact && fields.phoneOnWhatsapp,
    }),
  });
  const saved = toOwn(body?.profile);
  if (!saved) throw new ReporterError('unknown', 'No profile in the response');
  return saved;
}

/** Deletes the profile and any licence or letter sent with it. */
export async function deleteProfile(
  headers: Record<string, string>,
): Promise<void> {
  await request('profile', { method: 'DELETE', headers });
}

/**
 * Sends a licence (guides) or a letter (researchers) for staff to check.
 * A photo was made again by preparePhoto, so it carries no location.
 */
export async function requestCheck(
  role: ProfileRole,
  file: Attachment,
  headers: Record<string, string>,
): Promise<Check> {
  const form = new FormData();
  form.append('role', role);
  const name =
    file.type === 'application/pdf' ? 'document.pdf' : 'document.jpg';
  if (Platform.OS === 'web') {
    const blob = await (await fetch(file.uri)).blob();
    form.append('document', blob, name);
  } else {
    // React Native's FormData takes a file as {uri, name, type}.
    form.append('document', {
      uri: file.uri,
      name,
      type: file.type,
    } as unknown as Blob);
  }
  const body = await request('profile/verification', {
    method: 'POST',
    headers,
    body: form,
  });
  const check = toCheck(body?.verification);
  if (!check) throw new ReporterError('unknown', 'No check in the response');
  return check;
}

/** The number for a WhatsApp link: digits only, with Nepal's code. */
export function whatsappNumber(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  return /^9\d{9}$/.test(digits) ? `977${digits}` : digits;
}
