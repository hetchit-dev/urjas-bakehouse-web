/**
 * The only thing in the system that may say an order has been paid for.
 *
 * Not the browser, not the URL Stripe redirects to, not the customer. A
 * `paymentStatus` of `paid` in this database means Stripe sent a
 * signature-verified event saying so, and nothing else can put it there.
 *
 * Every function here is written to be **run twice**. Stripe retries on any
 * non-2xx and can deliver the same event more than once even when it does not,
 * so "this has already happened" is a normal input, not an error.
 */

import { Query } from 'node-appwrite'

import { LIMITS } from './config.js'

/**
 * Stages an order has already moved past.
 *
 * A payment confirmation can arrive after the bakehouse has started work — a
 * webhook retried an hour late, an admin who confirmed by hand. Dragging
 * `preparing` back to `confirmed` because a delayed event turned up would
 * rewrite the kitchen's queue from Stripe's clock.
 */
const BEYOND_CONFIRMED = new Set(['preparing', 'ready', 'completed'])

export async function findOrderById(tables, config, orderId) {
  try {
    return await tables.getRow({
      databaseId: config.databaseId,
      tableId: config.tables.orders,
      rowId: orderId,
    })
  } catch (error) {
    if (error?.code === 404) return undefined
    throw error
  }
}

/** For `charge.refunded`, which arrives with a payment intent and no order id. */
export async function findOrderByPaymentIntent(tables, config, paymentIntentId) {
  const page = await tables.listRows({
    databaseId: config.databaseId,
    tableId: config.tables.orders,
    queries: [Query.equal('stripePaymentIntentId', paymentIntentId), Query.limit(1)],
  })
  return page.rows[0]
}

const patch = (tables, config, orderId, data) =>
  tables.updateRow({
    databaseId: config.databaseId,
    tableId: config.tables.orders,
    rowId: orderId,
    data,
  })

/**
 * Marks an order paid and confirmed.
 *
 * Idempotent by state rather than by bookkeeping: an order already `paid` is
 * left exactly as it is, so a duplicate delivery writes nothing and cannot
 * reset `confirmedAt` to the time of the retry.
 */
export async function markPaid(tables, config, order, { paymentIntentId, chargeId }) {
  if (order.paymentStatus === 'paid') {
    return `already paid; ${order.orderNumber} untouched`
  }

  const status = BEYOND_CONFIRMED.has(order.status) ? order.status : 'confirmed'

  await patch(tables, config, order.$id, {
    paymentStatus: 'paid',
    status,
    confirmedAt: order.confirmedAt ?? new Date().toISOString(),
    ...(paymentIntentId ? { stripePaymentIntentId: paymentIntentId } : {}),
    ...(chargeId ? { stripeChargeId: chargeId } : {}),
  })

  return `${order.orderNumber} paid, status ${status}`
}

/**
 * Records that a payment is in flight but not settled.
 *
 * Only for the delayed methods Stripe supports; a card either works or does
 * not. The order stays `pending_payment` throughout, because nothing should be
 * baked on the strength of a payment that has not landed.
 */
export async function markProcessing(tables, config, order) {
  if (order.paymentStatus === 'paid') return `already paid; ${order.orderNumber} untouched`

  await patch(tables, config, order.$id, { paymentStatus: 'processing' })
  return `${order.orderNumber} payment processing`
}

export async function markFailed(tables, config, order) {
  if (order.paymentStatus === 'paid') return `already paid; ${order.orderNumber} untouched`

  /*
   * The order stays `pending_payment`, not cancelled. A declined card is very
   * often a customer reaching for a different one, and cancelling the order out
   * from under them would take the cake off the shelf mid-attempt.
   */
  await patch(tables, config, order.$id, { paymentStatus: 'failed' })
  return `${order.orderNumber} payment failed`
}

export async function markRefunded(tables, config, order, { chargeId, fullyRefunded }) {
  if (order.paymentStatus === 'refunded') return `${order.orderNumber} already refunded`

  /*
   * A partial refund is a money adjustment, not a cancelled order — the cake
   * may already have been collected. Only a full refund moves the order itself.
   *
   * **Stock is deliberately not returned here.** A refund can happen days
   * later, after the thing was baked and handed over; putting it back on the
   * shelf would invent inventory. Whether anything is resellable is a judgement
   * for whoever issued the refund, in the admin panel.
   */
  await patch(tables, config, order.$id, {
    paymentStatus: 'refunded',
    ...(fullyRefunded ? { status: 'refunded' } : {}),
    ...(chargeId ? { stripeChargeId: chargeId } : {}),
  })

  return `${order.orderNumber} refunded${fullyRefunded ? ' in full' : ' in part'}`
}

/* -------------------------------------------------------------------------- */
/*  Releasing reserved stock                                                  */
/* -------------------------------------------------------------------------- */

/**
 * Gives back the stock an abandoned checkout was holding.
 *
 * Stock is taken when the order is created, not when it is paid for, so that
 * two people cannot both buy the last cake while one of them is typing a card
 * number. The cost of that is a reservation that has to be released if the
 * payment never happens, which is what a Checkout session expiring means.
 *
 * Three separate guards stop this from inflating the shelf, because giving back
 * stock twice invents inventory that will be sold and cannot be baked:
 *
 * 1. `webhook_events` — the event is claimed before any work begins, so a
 *    duplicate delivery does not reach this function at all.
 * 2. `orders.stockReleasedAt` — set in the same transaction as the increments,
 *    so a release that has already happened is visible on the order itself,
 *    whatever the event table says.
 * 3. `order_items.stockTaken` — only lines that actually decremented a shelf
 *    give anything back. An untracked product took nothing and gets nothing.
 *
 * And a paid order is never released, whatever event turns up saying otherwise.
 */
export async function releaseStock(tables, config, order, reason) {
  if (order.paymentStatus === 'paid') {
    return `${order.orderNumber} is paid; stock left alone`
  }
  if (typeof order.stockReleasedAt === 'string' && order.stockReleasedAt.length > 0) {
    return `${order.orderNumber} stock already released`
  }

  const items = await tables.listRows({
    databaseId: config.databaseId,
    tableId: config.tables.orderItems,
    queries: [Query.equal('orderId', order.$id), Query.limit(LIMITS.maxOrderItems)],
  })

  /*
   * Summed per shelf before anything is written. Two lines of the same cake
   * with different messages came off one shelf and must go back as one
   * increment, or a partial failure halfway through leaves a shelf that is
   * right for one line and wrong for the other.
   */
  const restore = new Map()
  for (const item of items.rows) {
    if (item.stockTaken !== true) continue

    const table = item.type === 'cake' ? config.tables.productVariants : config.tables.products
    const rowId = item.type === 'cake' ? item.variantId : item.productId
    if (typeof rowId !== 'string' || rowId.length === 0) continue

    const key = `${table}:${rowId}`
    restore.set(key, (restore.get(key) ?? 0) + item.quantity)
  }

  const now = new Date().toISOString()
  const transaction = await tables.createTransaction({ ttl: LIMITS.transactionTtlSeconds })
  let committed = false

  try {
    for (const [key, quantity] of restore) {
      const split = key.indexOf(':')
      await tables.incrementRowColumn({
        databaseId: config.databaseId,
        tableId: key.slice(0, split),
        rowId: key.slice(split + 1),
        column: 'stock',
        value: quantity,
        transactionId: transaction.$id,
      })
    }

    await tables.updateRow({
      databaseId: config.databaseId,
      tableId: config.tables.orders,
      rowId: order.$id,
      data: {
        stockReleasedAt: now,
        status: 'cancelled',
        cancelledAt: order.cancelledAt ?? now,
        adminNote: [order.adminNote, `Stock released automatically: ${reason}.`]
          .filter((part) => typeof part === 'string' && part.length > 0)
          .join('\n')
          .slice(0, 1000),
      },
      transactionId: transaction.$id,
    })

    await tables.updateTransaction({ transactionId: transaction.$id, commit: true })
    committed = true
  } finally {
    if (!committed) {
      await tables.deleteTransaction({ transactionId: transaction.$id }).catch(() => undefined)
    }
  }

  const units = [...restore.values()].reduce((sum, quantity) => sum + quantity, 0)
  return `${order.orderNumber} cancelled, ${String(units)} unit(s) returned to stock`
}
