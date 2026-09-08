import type { PlacedOrderView } from './types'

/**
 * The two values every post-payment screen needs, read from the URL.
 *
 * They travel as query parameters because Stripe's `success_url` and
 * `cancel_url` are plain strings built server-side — one shape works for both,
 * for the link in a confirmation email, and for a customer who bookmarks the
 * page.
 *
 * `t` is the order's read token. It is a capability for **reading one order**
 * and nothing else: it cannot change an order, cannot list any, and names no
 * other record. It appears in the URL, which means it is in browser history, so
 * it is treated as a convenience rather than a secret — a signed-in customer's
 * session authorises them without it.
 */
export function readOrderParams(search: string): { orderNumber: string | null; token: string | null } {
  const params = new URLSearchParams(search)
  const orderNumber = params.get('order')
  const token = params.get('t')

  return {
    orderNumber: orderNumber !== null && orderNumber.length > 0 ? orderNumber : null,
    token: token !== null && token.length > 0 ? token : null,
  }
}

export function orderPath(base: string, orderNumber: string, token: string | null): string {
  const query = new URLSearchParams({ order: orderNumber, ...(token === null ? {} : { t: token }) })
  return `${base}?${query.toString()}`
}

/** Whether the money has actually arrived. The only thing that settles an order. */
export const isSettled = (order: PlacedOrderView): boolean => order.paymentStatus === 'paid'

/** Whether this order will never be paid — expired, cancelled or refunded. */
export const isFinished = (order: PlacedOrderView): boolean =>
  order.status === 'cancelled' || order.status === 'refunded'
