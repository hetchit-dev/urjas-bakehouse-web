/**
 * Money formatting.
 *
 * Every amount in the system is an **integer number of cents**. Floats are
 * never used for money: 0.1 + 0.2 is famously not 0.3, and a cart that is a
 * cent out is a cart nobody trusts. Cents are converted to a display string
 * here and nowhere else.
 */

import { env } from '@/lib/env'

const DEFAULT_LOCALE = 'en-CA'

/** `4200` → `"$42.00"`. */
export function formatMoney(
  cents: number,
  currency: string = env.currency,
  locale: string = DEFAULT_LOCALE,
): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol',
  }).format(cents / 100)
}

/**
 * Formats without the fraction when an amount is a whole dollar: `"$5"` rather
 * than `"$5.00"`. Useful in dense listings; avoid it at checkout, where exact
 * amounts reassure.
 */
export function formatMoneyCompact(
  cents: number,
  currency: string = env.currency,
  locale: string = DEFAULT_LOCALE,
): string {
  const isWhole = cents % 100 === 0

  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: isWhole ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(cents / 100)
}
