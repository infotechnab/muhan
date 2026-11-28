import data from '@/constants/places.json';

// Nepal's provinces, districts and municipalities, and the parks and forest
// offices with their buffer zones and range posts. The ids are the
// dashboard's database ids (its seeders create them in this order), so a
// report can be sent with them, and the list works without a connection.

export interface Place {
  id: number;
  en: string;
  ne: string;
}

export interface ChildPlace extends Place {
  parentId: number;
}

type Row = [number, string, string];
type ChildRow = [number, number, string, string];

const places = (rows: Row[]): Place[] =>
  rows.map(([id, en, ne]) => ({ id, en, ne }));
const children = (rows: ChildRow[]): ChildPlace[] =>
  rows.map(([id, parentId, en, ne]) => ({ id, parentId, en, ne }));

export const PROVINCES = places(data.provinces as Row[]);
export const DISTRICTS = children(data.districts as ChildRow[]);
export const MUNICIPALITIES = children(data.municipalities as ChildRow[]);
export const PARKS = places(data.parks as Row[]);
export const FORESTS = places(data.forests as Row[]);
export const BUFFER_ZONES = children(data.bufferZones as ChildRow[]);
export const RANGE_POSTS = children(data.rangePosts as ChildRow[]);

export const childrenOf = (list: ChildPlace[], parentId: number | null) =>
  parentId === null ? [] : list.filter((item) => item.parentId === parentId);

export const findPlace = (list: Place[], id: number | null) =>
  id === null ? undefined : list.find((item) => item.id === id);

/** The place's name in the app's language. */
export const placeName = (place: Place | undefined, language: string) =>
  place ? (language.startsWith('ne') ? place.ne : place.en) : '';
