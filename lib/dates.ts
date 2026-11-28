/** A date and time for people to read, such as "28 Nov 2026, 3:30 PM". */
export function formatDateTime(date: Date, language: string): string {
  const locale = language.startsWith('ne') ? 'ne-NP' : 'en-GB';
  try {
    return date.toLocaleString(locale, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return date.toLocaleString();
  }
}

/** A day for people to read, such as "28 Nov 2026". */
export function formatDay(date: Date, language: string): string {
  const locale = language.startsWith('ne') ? 'ne-NP' : 'en-GB';
  try {
    return date.toLocaleDateString(locale, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return date.toDateString();
  }
}

/** The value of an <input type="datetime-local"> for a date, in local time. */
export function toLocalInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
}
