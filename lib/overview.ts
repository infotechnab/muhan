import { BASE_API_URL } from '@/constants/ApiConfig';

// Public conflict totals from the dashboard (GET /api/v1/overview).
// No sign-in needed.

export interface SpeciesCount {
  key: string;
  engName: string;
  nepName: string;
  imageUrl: string | null;
  count: number;
}

export interface ConflictOverview {
  total: number;
  /** Animals with at least one conflict, most conflicts first. */
  species: SpeciesCount[];
  /** Conflicts with an animal that isn't in the dashboard's list. */
  others: number;
}

const toCount = (value: unknown) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
};

const toText = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

// Only load images over http(s), never other URL schemes from the API.
const toImageUrl = (value: unknown) => {
  const url = toText(value);
  return /^https?:\/\//i.test(url) ? url : null;
};

export function parseOverview(data: unknown): ConflictOverview {
  const body = (data ?? {}) as {
    conflictCount?: { totalCount?: unknown };
    animals?: Record<string, Record<string, unknown>>;
  };
  const animals = body.animals && typeof body.animals === 'object' ? body.animals : {};

  let others = 0;
  const species: SpeciesCount[] = [];

  for (const [key, animal] of Object.entries(animals)) {
    if (!animal || typeof animal !== 'object') continue;
    const count = toCount(animal.count);
    if (key === 'others') {
      others = count;
      continue;
    }
    if (count === 0) continue;
    const engName = toText(animal.eng_name) || key;
    species.push({
      key,
      engName,
      nepName: toText(animal.nep_name) || engName,
      imageUrl: toImageUrl(animal.image_url),
      count,
    });
  }

  species.sort((a, b) => b.count - a.count || a.engName.localeCompare(b.engName));

  return { total: toCount(body.conflictCount?.totalCount), species, others };
}

export async function fetchOverview(signal?: AbortSignal): Promise<ConflictOverview> {
  const response = await fetch(`${BASE_API_URL}/overview`, {
    headers: { Accept: 'application/json' },
    signal,
  });
  if (!response.ok) {
    throw new Error(`Overview request failed: ${response.status}`);
  }
  return parseOverview(await response.json());
}
