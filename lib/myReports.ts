import { DamageType } from '@/lib/conflict';
import { request, ReporterError } from '@/lib/reporter';

// The reports this person has sent: conflicts from conflict/lists/{id} and
// sightings from activity/mine.

export interface MyConflict {
  kind: 'conflict';
  key: string;
  number: string;
  animal: string;
  damage: DamageType[];
  date: Date | null;
  address: string;
  imageUrl: string | null;
}

/**
 * Where a sighting is in the checks: waiting, agreed by trusted members,
 * verified by park staff, or not accepted.
 */
export type ReviewStatus = 'submitted' | 'agreed' | 'verified' | 'rejected';

const REVIEW_STATUSES: readonly string[] = [
  'submitted',
  'agreed',
  'verified',
  'rejected',
];

export interface MySighting {
  kind: 'sighting';
  key: string;
  animal: string;
  otherAnimal: string | null;
  condition: string;
  site: string;
  date: Date | null;
  imageUrl: string | null;
  /** Null from a server without checks yet. */
  review: ReviewStatus | null;
  /** Why staff did not accept it. */
  reviewNote: string | null;
}

export type MyReport = MyConflict | MySighting;

/** The dashboard's event_types codes. */
const DAMAGE_CODES: Record<string, DamageType> = {
  '1': 'human',
  '2': 'livestock',
  '3': 'crops',
  '4': 'property',
  '5': 'other',
};

const text = (value: unknown) => (typeof value === 'string' ? value : '');

/** "2026-11-27 18:30:00" (saved in UTC) or an ISO date, or null. */
export function serverDate(value: unknown): Date | null {
  if (typeof value !== 'string' || !value.trim()) return null;
  const iso = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}(:\d{2})?$/.test(value.trim())
    ? `${value.trim().replace(' ', 'T')}Z`
    : value.trim();
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** A photo URL from the dashboard, or null for none or its placeholder. */
function photo(value: unknown): string | null {
  const url = text(value);
  if (!/^https?:\/\//i.test(url) || /place-holder\.png$/i.test(url))
    return null;
  return url;
}

function toConflict(row: any): MyConflict {
  return {
    kind: 'conflict',
    key: `conflict-${row?.id}`,
    number: text(row?.event_id),
    animal: text(row?.event_animal),
    damage: text(row?.event_types)
      .split(',')
      .map((code) => DAMAGE_CODES[code.trim()])
      .filter((type): type is DamageType => !!type),
    date: serverDate(row?.event_date),
    address: text(row?.address),
    imageUrl: photo(row?.image_url),
  };
}

function toSighting(row: any): MySighting {
  return {
    kind: 'sighting',
    key: `sighting-${row?.id}`,
    animal: text(row?.animal),
    otherAnimal: text(row?.other_animal) || null,
    condition: text(row?.condition),
    site: text(row?.site),
    date: serverDate(row?.reported_at),
    imageUrl: photo(row?.image_url),
    review: REVIEW_STATUSES.includes(row?.review_status)
      ? row.review_status
      : null,
    reviewNote:
      row?.review_status === 'rejected' ? text(row?.review_note) || null : null,
  };
}

/**
 * This person's reports, newest first. `sightingsListed` is false while the
 * dashboard doesn't list sightings yet (an older server).
 */
export async function fetchMyReports(
  reporterId: number,
  headers: Record<string, string>,
  signal?: AbortSignal,
): Promise<{ reports: MyReport[]; sightingsListed: boolean }> {
  const [conflicts, sightings] = await Promise.all([
    request(`conflict/lists/${reporterId}`, { method: 'GET', headers, signal }),
    request('activity/mine', { method: 'GET', headers, signal }).catch(
      (error) => {
        if (error instanceof ReporterError && error.code === 'not_found')
          return null;
        throw error;
      },
    ),
  ]);
  const reports: MyReport[] = [
    ...(Array.isArray(conflicts) ? conflicts.map(toConflict) : []),
    ...(Array.isArray(sightings?.activities)
      ? sightings.activities.map(toSighting)
      : []),
  ];
  reports.sort((a, b) => (b.date?.getTime() ?? 0) - (a.date?.getTime() ?? 0));
  return { reports, sightingsListed: sightings !== null };
}
