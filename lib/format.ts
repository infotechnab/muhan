import type { Language } from '@/i18n';

/** "16 Mar 2025" in English, the Nepali month names in Nepali. */
export function formatDate(value: string, language: Language): string {
  // WordPress gives the site's local time without a zone; the day is enough.
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return '';
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  try {
    return date.toLocaleDateString(language === 'ne' ? 'ne-NP' : 'en-GB', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return `${match[1]}-${match[2]}-${match[3]}`;
  }
}

/** "Nov 2026" in English, the Nepali month name in Nepali. */
export function formatMonth(value: string, language: Language): string {
  const match = value.match(/^(\d{4})-(\d{2})/);
  if (!match) return '';
  const date = new Date(Number(match[1]), Number(match[2]) - 1, 1);
  try {
    return date.toLocaleDateString(language === 'ne' ? 'ne-NP' : 'en-GB', {
      year: 'numeric',
      month: 'short',
    });
  } catch {
    return `${match[1]}-${match[2]}`;
  }
}
