import type { CartLine } from '@/features/cart/types'

import type { CheckoutLineRequest } from './types'

/**
 * The cart, reduced to what the server is allowed to hear about it.
 *
 * A `CartLine` carries a name, a unit price, a currency and an image, all read
 * from `localStorage` — which the customer controls completely. This function
 * is the gate: it copies across the identifiers and the quantity and drops
 * everything else on the floor.
 *
 * That is deliberately a *subtraction* rather than a validation. There is no
 * check here that the price is plausible, because the price is not going
 * anywhere: `CheckoutLineRequest` has no field to put one in, so no future edit
 * can accidentally start sending one. The catalogue decides what things cost —
 * see `functions/create-order/src/pricing.js`.
 */
export function buildQuoteLines(lines: readonly CartLine[]): CheckoutLineRequest[] {
  return lines.map((line) => ({
    lineId: line.id,
    productId: line.productId,
    quantity: line.quantity,
    ...(line.options.variantId === undefined ? {} : { variantId: line.options.variantId }),
    ...(line.options.flavourId === undefined ? {} : { flavourId: line.options.flavourId }),
    ...(line.options.message === undefined ? {} : { message: line.options.message }),
  }))
}

/**
 * A key that identifies one checkout attempt.
 *
 * Generated once when the customer reaches the payment step and reused for
 * every retry of that attempt — a double-tapped button, a request that timed
 * out but actually succeeded, a refresh mid-submit. The server returns the
 * order the first call created rather than making a second one.
 *
 * It must therefore **not** be regenerated per request. Keeping it in the
 * checkout's own session state, alongside the customer's details, is what makes
 * that true across a page reload.
 *
 * `crypto.randomUUID` needs a secure context, which every browser this site
 * runs in has; the fallback exists so a non-secure origin during local
 * development degrades to a still-unique value rather than throwing.
 */
export function newIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `ub-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 14)}`
}
