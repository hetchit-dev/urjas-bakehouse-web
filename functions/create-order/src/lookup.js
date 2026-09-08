/**
 * Reading an order back.
 *
 * The confirmation, payment-loading and payment-failure screens all need to see
 * an order that was just created. Two kinds of customer need to, and only one
 * of them has an account:
 *
 * - **Signed in.** The order row carries `read` permission for that user, so
 *   their session could fetch it directly. It still comes through here, because
 *   the shape those screens want is not the row.
 * - **A guest.** Their order carries no row permission at all — there is no
 *   account to grant one to. Without a path like this one there is no way to
 *   show somebody the order they placed thirty seconds ago.
 *
 * Authorisation is therefore one of two things: a verified session that owns
 * the order, or the order's own `accessToken`, which was generated with 32
 * bytes of `randomBytes` at creation and lives in the confirmation URL.
 *
 * ## What comes back
 *
 * A deliberate projection, not the row. `idempotencyKey`, `accessToken`, the
 * Stripe identifiers and `adminNote` never leave this function: they are either
 * credentials or someone else's notes, and none of them belongs on a receipt.
 */

import { timingSafeEqual } from 'node:crypto'

import { Query } from 'node-appwrite'

import { CheckoutError, ERROR_CODES } from './http.js'

/**
 * Compares two tokens without leaking how much of one is right.
 *
 * `===` on a secret returns as soon as two bytes differ, and the time that
 * takes is measurable over enough requests. It is a small risk for a
 * short-lived order token and a two-line fix, which makes it not worth
 * thinking about twice.
 */
function tokensMatch(supplied, stored) {
  if (typeof supplied !== 'string' || typeof stored !== 'string') return false
  if (supplied.length === 0 || stored.length === 0) return false

  const a = Buffer.from(supplied)
  const b = Buffer.from(stored)
  if (a.length !== b.length) return false

  return timingSafeEqual(a, b)
}

/*
 * One answer for "no such order" and "not yours".
 *
 * Distinguishing them turns the endpoint into a way to find out which order
 * numbers exist — and order numbers are sequential, so that is a short walk
 * from knowing how many orders the bakehouse has taken.
 */
const notFound = () =>
  new CheckoutError(ERROR_CODES.notFound, 'We could not find that order.')

/** The row, plus its items, or a refusal. Used by every read path below. */
export async function loadOrder(tables, config, { orderNumber, token, identity }) {
  const page = await tables.listRows({
    databaseId: config.databaseId,
    tableId: config.tables.orders,
    queries: [Query.equal('orderNumber', orderNumber), Query.limit(1)],
  })

  const order = page.rows[0]
  if (order === undefined) throw notFound()

  const ownsIt =
    identity.userId !== undefined &&
    typeof order.userId === 'string' &&
    order.userId === identity.userId

  if (!ownsIt && !tokensMatch(token, order.accessToken)) throw notFound()

  const items = await tables.listRows({
    databaseId: config.databaseId,
    tableId: config.tables.orderItems,
    queries: [Query.equal('orderId', order.$id), Query.orderAsc('lineNumber'), Query.limit(100)],
  })

  return { order, items: items.rows }
}

const text = (value) => (typeof value === 'string' && value.length > 0 ? value : undefined)

/**
 * Whether the customer can still pay for this order.
 *
 * True only while the order is genuinely waiting for money: not once it is
 * paid, and not once a session expired and the reserved stock went back on the
 * shelf — at that point the order is cancelled and paying for it would sell
 * something that is no longer held.
 */
export function canRetryPayment(order) {
  return (
    order.status === 'pending_payment' &&
    (order.paymentStatus === 'unpaid' || order.paymentStatus === 'failed')
  )
}

/** The order as the confirmation screens render it. */
export function projectOrder(order, items) {
  return {
    orderNumber: order.orderNumber,
    placedAt: order.$createdAt,
    status: order.status ?? 'pending_payment',
    paymentStatus: order.paymentStatus ?? 'unpaid',
    paymentMethod: text(order.paymentMethod) ?? null,
    canRetryPayment: canRetryPayment(order),
    customer: {
      firstName: order.firstName,
      lastName: text(order.lastName) ?? null,
      email: order.email,
      phone: text(order.phone) ?? null,
    },
    pickup: {
      date: order.pickupDate,
      window: text(order.pickupWindow) ?? null,
      location: text(order.pickupLocation) ?? null,
    },
    note: text(order.customerNote) ?? null,
    totals: {
      subtotalCents: order.subtotalCents,
      pickupFeeCents: order.pickupFeeCents ?? 0,
      taxCents: order.taxCents ?? 0,
      discountCents: order.discountCents ?? 0,
      totalCents: order.totalCents,
      itemCount: order.itemCount ?? 0,
      currency: order.currency ?? 'CAD',
    },
    lines: items.map((item) => ({
      lineNumber: item.lineNumber ?? 0,
      productId: item.productId,
      productName: item.productName,
      productSlug: text(item.productSlug) ?? null,
      sku: text(item.sku) ?? null,
      imageFileId: text(item.imageFileId) ?? null,
      type: item.type ?? 'standard',
      variantLabel: text(item.variantLabel) ?? null,
      weightGrams: Number.isInteger(item.weightGrams) ? item.weightGrams : null,
      flavourLabel: text(item.flavourLabel) ?? null,
      message: text(item.message) ?? null,
      unitPriceCents: item.unitPriceCents,
      quantity: item.quantity,
      lineTotalCents: item.lineTotalCents,
    })),
  }
}

/**
 * The order's own lines, in the shape the Stripe session builder wants.
 *
 * Read from `order_items` rather than re-priced from the catalogue, and that is
 * the whole point: a retry must charge what the customer already agreed to. If
 * the price went up in the meantime, re-pricing would quietly present them a
 * bigger number on Stripe's page than the one on the order they are paying for.
 */
export function linesForPayment(items) {
  return items.map((item) => ({
    productName: item.productName,
    unitPriceCents: item.unitPriceCents,
    quantity: item.quantity,
    ...(text(item.variantLabel) === undefined ? {} : { variantLabel: item.variantLabel }),
    ...(text(item.flavourLabel) === undefined ? {} : { flavourLabel: item.flavourLabel }),
    ...(text(item.message) === undefined ? {} : { message: item.message }),
  }))
}

/** The order's recorded totals — never recomputed when taking payment. */
export function totalsOf(order) {
  return {
    subtotalCents: order.subtotalCents,
    pickupFeeCents: order.pickupFeeCents ?? 0,
    taxCents: order.taxCents ?? 0,
    discountCents: order.discountCents ?? 0,
    totalCents: order.totalCents,
    itemCount: order.itemCount ?? 0,
    currency: order.currency ?? 'CAD',
  }
}
