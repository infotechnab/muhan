import { Platform } from 'react-native';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import { BASE_API_URL } from '@/constants/ApiConfig';
import { ReporterError } from '@/lib/reporter';

// Wildlife sightings, sent to the dashboard's POST /api/v1/activity/store.
// The values are the ones the dashboard stores and its staff filter by.

export const ANIMALS = [
  { value: 'Elephant', key: 'elephant' },
  { value: 'Rhinocerous', key: 'rhino' },
  { value: 'Tiger', key: 'tiger' },
  { value: 'Leopard', key: 'leopard' },
  { value: 'Bear', key: 'bear' },
  { value: 'Snow Leopard', key: 'snowLeopard' },
  { value: 'Wolf', key: 'wolf' },
  { value: 'Wild Dog', key: 'wildDog' },
  { value: 'Mugger Crocodile', key: 'crocodile' },
  { value: 'Python', key: 'python' },
  { value: 'Gaur', key: 'gaur' },
  { value: 'Monkey', key: 'monkey' },
  { value: 'Blue Bull', key: 'blueBull' },
  { value: 'Birds', key: 'birds' },
  { value: 'Others', key: 'other' },
] as const;

/** How many animals show before "More". */
export const COMMON_ANIMALS = 4;

/**
 * Sightings of these are texted to the area's officials, with the reporter's
 * name and number, and pushed without the name to phones nearby that turned
 * alerts on (see the dashboard's ActivityController::sendAlerts).
 */
export const ALERT_ANIMALS: readonly string[] = [
  'Elephant',
  'Rhinocerous',
  'Tiger',
  'Leopard',
  'Bear',
  'Snow Leopard',
  'Wolf',
];

export const CONDITIONS = [
  { value: 'Normal', key: 'calm' },
  { value: 'With Young', key: 'withYoung' },
  { value: 'Raged', key: 'aggressive' },
  { value: 'Injured', key: 'injured' },
  { value: 'Single', key: 'single' },
  { value: 'In group', key: 'group' },
  { value: 'Dead', key: 'dead' },
] as const;

export const SITES = [
  { value: 'village', key: 'village' },
  { value: 'forest', key: 'forest' },
  { value: 'crop_land', key: 'cropLand' },
] as const;

export type AnimalValue = (typeof ANIMALS)[number]['value'];
export type ConditionValue = (typeof CONDITIONS)[number]['value'];
export type SiteValue = (typeof SITES)[number]['value'];

export const MAX_PHOTOS = 3;
const MAX_PHOTO_SIDE = 1600;

export interface Photo {
  uri: string;
  width: number;
  height: number;
}

export interface Sighting {
  /**
   * The app's own id for this sighting, sent as its Idempotency-Key. The
   * same for every try, so the server saves it once even if an answer is
   * lost and it is sent again.
   */
  clientId: string;
  /** When it was seen (ISO, UTC). It can be sent hours later. */
  seenAt: string;
  animal: AnimalValue;
  otherAnimal: string;
  condition: ConditionValue;
  site: SiteValue;
  lat: number;
  lng: number;
  photos: Photo[];
}

/** A new id for a sighting: letters, digits and dashes only. */
export function newSightingId(reporterId: number, now = Date.now()): string {
  const random = Math.random().toString(36).slice(2, 10).padEnd(8, '0');
  return `s-${reporterId}-${now.toString(36)}-${random}`;
}

/**
 * Makes a picked photo ready to send: at most 1600 px on its longest side,
 * saved again as JPEG. Saving again also drops the EXIF data, which can hold
 * the phone's exact position and model.
 */
export async function preparePhoto(asset: {
  uri: string;
  width: number;
  height: number;
}): Promise<Photo> {
  const context = ImageManipulator.manipulate(asset.uri);
  const longest = Math.max(asset.width, asset.height);
  if (longest > MAX_PHOTO_SIDE) {
    context.resize(
      asset.width >= asset.height
        ? { width: MAX_PHOTO_SIDE }
        : { height: MAX_PHOTO_SIDE },
    );
  }
  const image = await context.renderAsync();
  const saved = await image.saveAsync({
    compress: 0.7,
    format: SaveFormat.JPEG,
  });
  return { uri: saved.uri, width: saved.width, height: saved.height };
}

async function appendPhoto(form: FormData, index: number, photo: Photo) {
  const name = `photo_${index + 1}.jpg`;
  if (Platform.OS === 'web') {
    const blob = await (await fetch(photo.uri)).blob();
    form.append(`image[${index}]`, blob, name);
  } else {
    // React Native's FormData takes a file as {uri, name, type}.
    form.append(`image[${index}]`, {
      uri: photo.uri,
      name,
      type: 'image/jpeg',
    } as unknown as Blob);
  }
}

/** Sends a sighting as the signed-in reporter. */
export async function sendSighting(
  sighting: Sighting,
  headers: Record<string, string>,
): Promise<void> {
  const form = new FormData();
  form.append('wildlife', sighting.animal);
  const other = sighting.otherAnimal.trim();
  if (sighting.animal === 'Others' && other)
    form.append('other_animal', other.slice(0, 100));
  form.append('condition', sighting.condition);
  form.append('site', sighting.site);
  form.append('lat', sighting.lat.toFixed(6));
  form.append('long', sighting.lng.toFixed(6));
  form.append('seen_at', sighting.seenAt);
  for (const [index, photo] of sighting.photos.slice(0, MAX_PHOTOS).entries()) {
    await appendPhoto(form, index, photo);
  }

  let response: Response;
  try {
    // No Content-Type: fetch adds the multipart boundary itself.
    response = await fetch(`${BASE_API_URL}/activity/store`, {
      method: 'POST',
      headers: {
        ...headers,
        Accept: 'application/json',
        'Idempotency-Key': sighting.clientId,
      },
      body: form,
    });
  } catch (error) {
    throw new ReporterError('network', String(error));
  }

  let body: any = null;
  try {
    body = await response.json();
  } catch {
    // Not JSON.
  }
  if (response.ok && body?.status === true) return;

  const message = typeof body?.message === 'string' ? body.message : '';
  if (response.status === 401) throw new ReporterError('unauthorized', message);
  if (response.status === 403) throw new ReporterError('suspended', message); // the dashboard refuses suspended accounts
  if (response.status === 422) throw new ReporterError('invalid', message);
  if (response.status === 429) throw new ReporterError('too_many', message);
  throw new ReporterError('unknown', message);
}
