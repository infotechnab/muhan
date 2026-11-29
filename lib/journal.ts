import { serverDate } from '@/lib/myReports';
import { request, ReporterError } from '@/lib/reporter';

// My Journal: what this person's wildlife sightings added up to, from
// GET journal on the dashboard. Only sightings park staff verified count on
// their public profile.

export interface JournalSpecies {
  /** The animal as saved, such as "Rhinocerous" or "Others". */
  animal: string;
  /** The name typed for "Others". */
  otherAnimal: string | null;
  /** Sightings of it, not counting ones staff did not accept. */
  seen: number;
  /** Of those, verified by staff. */
  verified: number;
  firstSeen: Date | null;
}

export interface Journal {
  sightings: number;
  verified: number;
  /** Waiting for a check, or agreed by members but not checked yet. */
  waiting: number;
  rejected: number;
  /** The life list: most often seen first. */
  species: JournalSpecies[];
}

/** A whole number of 0 or more, whatever the server sent. */
const count = (value: unknown) =>
  typeof value === 'number' && Number.isFinite(value) && value > 0
    ? Math.floor(value)
    : 0;

const text = (value: unknown) =>
  typeof value === 'string' ? value.trim() : '';

function toSpecies(row: any): JournalSpecies | null {
  const animal = text(row?.animal);
  if (!animal) return null;
  return {
    animal,
    otherAnimal: animal === 'Others' ? text(row?.other_animal) || null : null,
    seen: count(row?.seen),
    verified: count(row?.verified),
    firstSeen: serverDate(row?.first_seen),
  };
}

/**
 * This person's journal, or null while the dashboard doesn't have one yet
 * (an older server).
 */
export async function fetchJournal(
  headers: Record<string, string>,
  signal?: AbortSignal,
): Promise<Journal | null> {
  let body: any;
  try {
    body = await request('journal', { method: 'GET', headers, signal });
  } catch (error) {
    if (error instanceof ReporterError && error.code === 'not_found')
      return null;
    throw error;
  }
  const journal = body?.journal;
  if (!journal || typeof journal !== 'object') return null;
  return {
    sightings: count(journal.sightings),
    verified: count(journal.verified),
    waiting: count(journal.waiting),
    rejected: count(journal.rejected),
    species: Array.isArray(journal.species)
      ? journal.species
          .map(toSpecies)
          .filter(
            (species: JournalSpecies | null): species is JournalSpecies =>
              species !== null,
          )
      : [],
  };
}
