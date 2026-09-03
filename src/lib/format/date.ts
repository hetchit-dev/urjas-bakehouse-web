/**
 * Date formatting.
 *
 * Dates arrive as ISO 8601 strings from Appwrite and are formatted here and
 * nowhere else, so the whole site reads dates the same way.
 *
 * The locale is `en-CA` to match the currency formatting, and the timezone is
 * left to the browser: a pickup window means the customer's local time, and
 * forcing Toronto's would show the wrong hour to anyone travelling.
 */

const LOCALE = 'en-CA'

function toDate(value: string): Date | null {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

/** `"2026-09-03T14:00:00Z"` → `"3 September 2026"`. */
export function formatDate(value: string): string {
  const date = toDate(value)
  if (!date) return '—'

  return new Intl.DateTimeFormat(LOCALE, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date)
}

/** `"2026-09-03T14:00:00Z"` → `"3 September 2026, 10:00 a.m."`. */
export function formatDateTime(value: string): string {
  const date = toDate(value)
  if (!date) return '—'

  return new Intl.DateTimeFormat(LOCALE, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}

/** Short form for dense lists: `"3 Sep 2026"`. */
export function formatDateShort(value: string): string {
  const date = toDate(value)
  if (!date) return '—'

  return new Intl.DateTimeFormat(LOCALE, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date)
}
