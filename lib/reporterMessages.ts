import type { TFunction } from 'i18next';

import { ReporterError } from '@/lib/reporter';

/** The message to show for a failed sign-in step. */
export function reporterErrorMessage(t: TFunction, error: unknown): string {
  const code = error instanceof ReporterError ? error.code : 'unknown';
  switch (code) {
    case 'wrong_code':
      return t('phone.errors.wrongCode');
    case 'expired':
      return t('phone.errors.expired');
    case 'suspended':
      return t('phone.errors.suspended');
    case 'too_many':
      return t('phone.errors.tooMany');
    case 'network':
      return t('phone.errors.network');
    case 'invalid':
      return t('phone.errors.phone');
    default:
      return t('phone.errors.unknown');
  }
}

/**
 * The screen to return to after signing in. Only paths inside the app are
 * allowed, so a link can't send someone to another site.
 */
export function safeNext(value: unknown, fallback = '/profile'): string {
  if (typeof value !== 'string') return fallback;
  return /^\/(?!\/)[A-Za-z0-9/_\-?=&.]*$/.test(value) ? value : fallback;
}
