/**
 * Writing the order.
 *
 * ## All of it, or none of it
 *
 * An order is an `orders` row, one `order_items` row per line, a stock
 * decrement per shelf, and possibly a slot booking. Written one call at a time,
 * a failure halfway leaves an order with three of its five items, or stock
 * taken for an order that does not exist. Appwrite supports transactions, so
 * all of that is staged and committed together — verified against this project:
 * a staged row is invisible to a reader outside the transaction, a rolled-back
 * one never appears, and a unique-index violation is refused at commit with a
 * 409 rather than being written.
 *
 * ## Nobody else can write here
 *
 * `orders` and `order_items` have **no create permission for any role** —
 * not Any, not Users, not the admins team. The only way a row appears in either
 * table is this function, which authenticates with a server API key that
 * bypasses table permissions. That is the structural half of "the client cannot
 * set a price": even a perfectly forged request has nowhere to write.
 *
 * ## Stock is taken here, not merely checked
 *
 * `decrementRowColumn` with `min: 0` is an atomic floor in the database. Two
 * customers racing for the last cake do not both pass a check — the second
 * decrement is refused, and its transaction never commits. Verified: a
 * decrement that would cross the floor is rejected and leaves the value
 * untouched.
 */

import { randomBytes } from 'node:crypto'

import { Permission, Query, Role } from 'node-appwrite'

import { LIMITS } from './config.js'
import { conflict } from './http.js'
import { claimOrderNumber } from './orderNumber.js'

/**
 * A reservation guard refused the write: stock hit its floor, or a pickup slot
 * hit its capacity.
 *
 * Raised as its own type rather than as a finished customer-facing error
 * because at this point we know only that *a* guard fired, not which one. The
 * caller recovers by re-pricing the basket and re-checking the slot, which
 * turns "something conflicted" into "the 1kg Kunafa sold out" — see
 * `main.js`.
 */
export class ReservationConflict extends Error {
  constructor(cause) {
    super('A stock or capacity guard refused the order.')
    this.name = 'ReservationConflict'
    this.cause = cause
  }
}

/**
 * Whether an Appwrite failure is one of those guards.
 *
 * `min`/`max` on an atomic increment surface as a 400 whose type names the
 * limit. It arrives from two places — when the operation is staged, and again
 * at commit if a concurrent transaction got there first — and the type is the
 * same either way, which is what makes one check enough.
 */
const isLimitRefusal = (error) =>
  error?.code === 400 &&
  (error?.type === 'attribute_limit_exceeded' || error?.type === 'column_limit_exceeded')

/** `ord-` plus 24 hex characters: 28 of the 36 an Appwrite row id allows. */
const newOrderId = () => `ord-${randomBytes(12).toString('hex')}`
const newItemId = () => `itm-${randomBytes(12).toString('hex')}`

/** Appwrite rejects an explicit `undefined`; an absent column is what we mean. */
const defined = (object) =>
  Object.fromEntries(Object.entries(object).filter(([, value]) => value !== undefined))

/**
 * Finds the order a previous attempt with this key created.
 *
 * The key is supplied by the browser, which makes it a capability as much as an
 * identifier: whoever presents it is handed the order. So the caller also
 * checks that the requester is the same customer before reusing one — see
 * `matchesRequester`.
 */
export async function findOrderByIdempotencyKey(tables, config, idempotencyKey) {
  const page = await tables.listRows({
    databaseId: config.databaseId,
    tableId: config.tables.orders,
    queries: [Query.equal('idempotencyKey', idempotencyKey), Query.limit(1)],
  })
  return page.rows[0]
}

/**
 * Whether this requester may be handed the order that key already created.
 *
 * A signed-in customer must be the same account. A guest must present the same
 * email address. Without this, guessing somebody else's idempotency key would
 * return their name, their phone number and what they bought.
 */
export function matchesRequester(order, { userId, email }) {
  if (userId !== undefined && typeof order.userId === 'string' && order.userId.length > 0) {
    return order.userId === userId
  }
  return typeof order.email === 'string' && order.email.toLowerCase() === email
}

function buildOrderRow({ orderNumber, idempotencyKey, identity, customer, pickup, totals, note, paymentMethod }) {
  return defined({
    orderNumber,
    idempotencyKey,
    userId: identity.userId,
    email: customer.email,
    firstName: customer.firstName,
    lastName: customer.lastName,
    phone: customer.phone,
    /*
     * Both stamped by the server, never taken from the request. An order
     * arrives unpaid and unconfirmed; only a payment webhook or an
     * administrator moves it on from there.
     */
    status: 'pending_payment',
    paymentStatus: 'unpaid',
    paymentMethod,
    subtotalCents: totals.subtotalCents,
    pickupFeeCents: totals.pickupFeeCents,
    taxCents: totals.taxCents,
    discountCents: totals.discountCents,
    totalCents: totals.totalCents,
    currency: totals.currency,
    itemCount: totals.itemCount,
    pickupDate: pickup.pickupDate,
    pickupSlotId: pickup.pickupSlotId,
    pickupWindow: pickup.pickupWindow,
    pickupLocation: pickup.pickupLocation,
    customerNote: note,
    marketingOptIn: customer.marketingOptIn,
  })
}

function buildItemRow(line, index, orderId, orderNumber) {
  return defined({
    orderId,
    orderNumber,
    productId: line.productId,
    productName: line.productName,
    productSlug: line.productSlug,
    sku: line.sku,
    imageFileId: line.imageFileId,
    type: line.type,
    variantId: line.variantId,
    variantLabel: line.variantLabel,
    weightGrams: line.weightGrams,
    flavourId: line.flavourId,
    flavourLabel: line.flavourLabel,
    message: line.message,
    unitPriceCents: line.unitPriceCents,
    quantity: line.quantity,
    lineTotalCents: line.lineTotalCents,
    lineNumber: index,
  })
}

/**
 * Per-row read permission for the buyer.
 *
 * Written at creation because that is the only moment the buyer is known. A
 * signed-in customer gets `read` and nothing else: an order is a record of a
 * commitment, and letting the person who made it edit or delete it afterwards
 * is not a feature. Guests get no row permission at all — their order is
 * reachable only by administrators, or by a lookup that demands the order
 * number *and* the email address.
 */
const rowPermissions = (identity) =>
  identity.userId === undefined ? [] : [Permission.read(Role.user(identity.userId))]

async function writeOnce(tables, config, plan, orderNumber) {
  const orderId = newOrderId()
  const permissions = rowPermissions(plan.identity)
  const transaction = await tables.createTransaction({ ttl: LIMITS.transactionTtlSeconds })
  let committed = false

  try {
    await tables.createRow({
      databaseId: config.databaseId,
      tableId: config.tables.orders,
      rowId: orderId,
      data: buildOrderRow({ ...plan, orderNumber }),
      permissions,
      transactionId: transaction.$id,
    })

    for (const [index, line] of plan.lines.entries()) {
      await tables.createRow({
        databaseId: config.databaseId,
        tableId: config.tables.orderItems,
        rowId: newItemId(),
        data: buildItemRow(line, index, orderId, orderNumber),
        permissions,
        transactionId: transaction.$id,
      })
    }

    for (const reservation of plan.reservations) {
      try {
        await tables.decrementRowColumn({
          databaseId: config.databaseId,
          tableId: reservation.table,
          rowId: reservation.rowId,
          column: 'stock',
          value: reservation.quantity,
          min: 0,
          transactionId: transaction.$id,
        })
      } catch (error) {
        if (isLimitRefusal(error)) throw new ReservationConflict(error)
        throw error
      }
    }

    if (plan.pickup.slot !== undefined) {
      try {
        await tables.incrementRowColumn({
          databaseId: config.databaseId,
          tableId: config.tables.pickupSlots,
          rowId: plan.pickup.slot.id,
          column: 'bookedCount',
          value: 1,
          max: plan.pickup.slot.capacity,
          transactionId: transaction.$id,
        })
      } catch (error) {
        if (isLimitRefusal(error)) throw new ReservationConflict(error)
        throw error
      }
    }

    /*
     * The guards fire again here. Two executions can each stage a decrement
     * that was legal against the stock they read, and only one of them can be
     * right — the loser is refused at commit, with the same 400 the stage-time
     * refusal uses. Nothing it staged is written.
     */
    try {
      await tables.updateTransaction({ transactionId: transaction.$id, commit: true })
    } catch (error) {
      if (isLimitRefusal(error)) throw new ReservationConflict(error)
      throw error
    }
    committed = true
  } finally {
    if (!committed) {
      // Rolling back is best-effort: a transaction that already failed at
      // commit is gone, and one that is merely abandoned expires on its TTL.
      // Either way nothing was written, so a failure here is not worth
      // replacing the customer's actual error with.
      await tables.deleteTransaction({ transactionId: transaction.$id }).catch(() => undefined)
    }
  }

  return { orderId, orderNumber }
}

/**
 * Creates the order, retrying only the one thing that is worth retrying.
 *
 * A 409 at commit means a unique index refused the write, and there are exactly
 * two unique indexes on `orders`. Which one fired is not in the error, so the
 * idempotency key is looked up: if an order with it exists, that was the
 * conflict and the existing order is the right answer. If not, the order number
 * was taken, so a fresh one is claimed and the write is attempted again.
 */
export async function createPendingOrder(tables, config, plan, { timeZone } = {}) {
  for (let attempt = 0; attempt < LIMITS.orderNumberAttempts; attempt += 1) {
    const { orderNumber } = await claimOrderNumber(tables, config, { timeZone })

    try {
      const written = await writeOnce(tables, config, plan, orderNumber)
      return { ...written, reused: false }
    } catch (error) {
      // A reservation conflict is not something a different order number
      // fixes. Retrying would re-stage the same decrement against the same
      // empty shelf and burn four more numbers doing it.
      if (error instanceof ReservationConflict) throw error
      if (error?.code !== 409) throw error

      const existing = await findOrderByIdempotencyKey(tables, config, plan.idempotencyKey)
      if (existing !== undefined) {
        if (!matchesRequester(existing, plan.identity.forMatching)) {
          throw conflict('That order could not be placed. Please start checkout again.')
        }
        return { orderId: existing.$id, orderNumber: existing.orderNumber, reused: true }
      }
      // Not the idempotency index, so it was the order number. Take another.
    }
  }

  throw conflict(
    'We could not assign an order number just now. Please try again in a moment — nothing was charged.',
  )
}
