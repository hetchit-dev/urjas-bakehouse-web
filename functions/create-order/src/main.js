/**
 * `create-order` — the server-authoritative checkout for Urja's Bakehouse.
 *
 * Two routes, one pricing engine:
 *
 *   POST /checkout/quote  — prices a basket. Writes nothing.
 *   POST /checkout/order  — prices a basket and creates a pending order.
 *   GET  /health          — whether the function is configured. No secrets.
 *
 * ## Why two routes and not one
 *
 * The customer must be able to see what an order will cost *before* placing it,
 * and the number they are shown has to be the number they are charged. Two
 * routes over one shared `priceBasket` is what guarantees that: the quote is
 * not a separate estimate written somewhere else, it is the same calculation
 * with the writes left out.
 *
 * `/checkout/quote` is also the seam Stripe attaches to. A PaymentIntent needs
 * a server-decided amount before the customer sees a card field; that amount is
 * `totals.totalCents` from this route, and the `payment` block in both
 * responses is where the provider and its client secret will appear. Nothing
 * about Stripe is implemented here — see docs/APPWRITE_SETUP.md §11.2.
 *
 * ## The rule this function exists to enforce
 *
 * The browser sends **identifiers and quantities**. Prices, names, totals,
 * order numbers, statuses and stock levels are decided here, from the database,
 * every time. A request that includes a price is not rejected — it is simply
 * ignored, which is a stronger property: there is no code path in which a
 * client-supplied number reaches an order.
 */

import { Client, TablesDB } from 'node-appwrite'

import { loadCatalogue, loadSettings } from './catalog.js'
import { readConfig } from './config.js'
import { CheckoutError, ERROR_CODES, newRequestId, sendError, sendOk } from './http.js'
import { resolveIdentity } from './identity.js'
import { parseOrderRequest, parseQuoteRequest } from './input.js'
import {
  ReservationConflict,
  createPendingOrder,
  findOrderByIdempotencyKey,
  matchesRequester,
} from './orders.js'
import { resolvePickup } from './pickup.js'
import { priceBasket } from './pricing.js'

/** The bakehouse's own calendar, for order numbering. */
const TIME_ZONE = process.env.ORDER_TIMEZONE ?? 'America/Toronto'

/**
 * The block Stripe will fill in.
 *
 * `provider: null` and `clientSecret: null` are not placeholders standing in
 * for something that exists — they say, truthfully, that no payment provider is
 * connected and this order is settled at the counter. When Stripe lands, the
 * amount is already here and already server-decided.
 */
const paymentBlock = (totals) => ({
  required: totals.totalCents > 0,
  provider: null,
  method: 'pay_at_pickup',
  amountCents: totals.totalCents,
  currency: totals.currency,
  clientSecret: null,
})

async function priceRequest(tables, config, lines) {
  const [catalogue, settings] = await Promise.all([
    loadCatalogue(tables, config, lines),
    loadSettings(tables, config),
  ])
  return { settings, priced: priceBasket({ lines, catalogue, settings }) }
}

/* -------------------------------------------------------------------------- */
/*  POST /checkout/quote                                                      */
/* -------------------------------------------------------------------------- */

async function handleQuote(tables, config, body) {
  const request = parseQuoteRequest(body)
  const { settings, priced } = await priceRequest(tables, config, request.lines)

  return {
    lines: priced.lines,
    rejected: priced.rejected,
    totals: priced.totals,
    /** True when this basket could be ordered exactly as it stands. */
    fulfillable: priced.rejected.length === 0 && priced.lines.length > 0,
    pickup: {
      leadTimeHours: settings.leadTimeHours ?? 48,
      ...(settings.pickupLocation.length > 0 ? { location: settings.pickupLocation } : {}),
    },
    payment: paymentBlock(priced.totals),
  }
}

/* -------------------------------------------------------------------------- */
/*  POST /checkout/order                                                      */
/* -------------------------------------------------------------------------- */

async function handleCreate(tables, config, body, headers) {
  const request = parseOrderRequest(body)
  const identity = await resolveIdentity(config, headers)
  const forMatching = {
    ...(identity.userId === undefined ? {} : { userId: identity.userId }),
    email: request.customer.email,
  }

  /*
   * Checked before any work is done, so a customer who double-taps "Place
   * order" gets their order back rather than a second one — and so a retry
   * does not burn an order number or re-run the catalogue reads.
   */
  const existing = await findOrderByIdempotencyKey(tables, config, request.idempotencyKey)
  if (existing !== undefined) {
    if (!matchesRequester(existing, forMatching)) {
      throw new CheckoutError(
        ERROR_CODES.conflict,
        'That order could not be placed. Please start checkout again.',
      )
    }
    return describeOrder(existing, { reused: true })
  }

  const { settings, priced } = await priceRequest(tables, config, request.lines)

  /*
   * A basket that no longer matches the catalogue does not become a smaller
   * order. Deciding on somebody's behalf that they still want the other four
   * things is not a decision this function gets to make, and an order that
   * silently dropped a line is a complaint at the pickup counter.
   */
  if (priced.rejected.length > 0 || priced.lines.length === 0) {
    throw new CheckoutError(
      ERROR_CODES.cartChanged,
      priced.lines.length === 0
        ? 'Nothing in your basket is available to order right now.'
        : 'Some things in your basket changed while you were shopping. Please review them and try again.',
      { lines: priced.rejected, totals: priced.totals },
    )
  }

  const pickup = await resolvePickup(tables, config, settings, request.pickup)

  let written
  try {
    written = await createPendingOrder(
      tables,
      config,
      {
        idempotencyKey: request.idempotencyKey,
        identity: { ...identity, forMatching },
        customer: request.customer,
        lines: priced.lines,
        reservations: priced.reservations,
        totals: priced.totals,
        pickup,
        paymentMethod: request.paymentMethod,
        ...(request.note === undefined ? {} : { note: request.note }),
      },
      { timeZone: TIME_ZONE },
    )
  } catch (thrown) {
    if (!(thrown instanceof ReservationConflict)) throw thrown
    throw await explainConflict(tables, config, request, settings)
  }

  return {
    orderId: written.orderId,
    orderNumber: written.orderNumber,
    reused: written.reused,
    status: 'pending_payment',
    paymentStatus: 'unpaid',
    totals: priced.totals,
    pickup: {
      date: pickup.pickupDate,
      ...(pickup.pickupWindow === undefined ? {} : { window: pickup.pickupWindow }),
      ...(pickup.pickupLocation === undefined ? {} : { location: pickup.pickupLocation }),
    },
    payment: paymentBlock(priced.totals),
  }
}

/**
 * Turns "a guard refused the write" into a sentence naming what changed.
 *
 * A reservation conflict means somebody else committed first, between this
 * request pricing the basket and writing it. Rather than pass that on as a
 * shrug, the basket is priced again and the slot re-checked: by now the shelf
 * really is empty, so the fresh rejections say which item, in the same shape
 * the quote route uses.
 *
 * If the second look finds nothing wrong — the winner's order was cancelled in
 * the meantime, say — the honest answer is that it was a collision and the
 * customer should try again. Nothing was written either way.
 */
async function explainConflict(tables, config, request, settings) {
  try {
    await resolvePickup(tables, config, settings, request.pickup)
  } catch (pickupError) {
    if (pickupError instanceof CheckoutError) return pickupError
    throw pickupError
  }

  const { priced } = await priceRequest(tables, config, request.lines)

  if (priced.rejected.length > 0) {
    return new CheckoutError(
      ERROR_CODES.cartChanged,
      'Somebody ordered the last of something while you were checking out. Please review your basket and try again.',
      { lines: priced.rejected, totals: priced.totals },
    )
  }

  return new CheckoutError(
    ERROR_CODES.cartChanged,
    'Two orders arrived at once and yours could not be completed. Nothing was charged — please try again.',
  )
}

/** The reply for an order this request did not create — a retried submission. */
function describeOrder(row, { reused }) {
  const totals = {
    subtotalCents: row.subtotalCents,
    pickupFeeCents: row.pickupFeeCents ?? 0,
    taxCents: row.taxCents ?? 0,
    discountCents: row.discountCents ?? 0,
    totalCents: row.totalCents,
    itemCount: row.itemCount ?? 0,
    currency: row.currency ?? 'CAD',
  }

  return {
    orderId: row.$id,
    orderNumber: row.orderNumber,
    reused,
    status: row.status ?? 'pending_payment',
    paymentStatus: row.paymentStatus ?? 'unpaid',
    totals,
    pickup: {
      date: row.pickupDate,
      ...(row.pickupWindow ? { window: row.pickupWindow } : {}),
      ...(row.pickupLocation ? { location: row.pickupLocation } : {}),
    },
    payment: paymentBlock(totals),
  }
}

/* -------------------------------------------------------------------------- */
/*  Entry point                                                               */
/* -------------------------------------------------------------------------- */

export default async ({ req, res, log, error }) => {
  const requestId = newRequestId()
  const { config, missing } = readConfig(process.env)
  const path = (req.path ?? '/').replace(/\/+$/, '') || '/'

  if (path === '/health' && req.method === 'GET') {
    return sendOk(res, requestId, {
      configured: missing.length === 0,
      missing,
      database: config.databaseId,
      currency: config.currency,
      timeZone: TIME_ZONE,
    })
  }

  if (missing.length > 0) {
    error(`[${requestId}] not configured; missing ${missing.join(', ')}`)
    return sendError(
      res,
      requestId,
      new CheckoutError(
        ERROR_CODES.misconfigured,
        'Checkout is not available right now. Please try again shortly.',
      ),
    )
  }

  const tables = new TablesDB(
    new Client().setEndpoint(config.endpoint).setProject(config.projectId).setKey(config.apiKey),
  )

  try {
    const body = req.bodyJson ?? (req.bodyText ? JSON.parse(req.bodyText) : {})

    if (req.method === 'POST' && path === '/checkout/quote') {
      const data = await handleQuote(tables, config, body)
      log(`[${requestId}] quote: ${String(data.lines.length)} priced, ${String(data.rejected.length)} rejected, total ${String(data.totals.totalCents)}`)
      return sendOk(res, requestId, data)
    }

    if (req.method === 'POST' && path === '/checkout/order') {
      const data = await handleCreate(tables, config, body, req.headers ?? {})
      log(`[${requestId}] order ${data.orderNumber} ${data.reused ? '(reused)' : 'created'} total ${String(data.totals.totalCents)}`)
      return sendOk(res, requestId, data, data.reused ? 200 : 201)
    }

    return sendError(
      res,
      requestId,
      new CheckoutError(ERROR_CODES.notFound, 'No such endpoint.'),
    )
  } catch (thrown) {
    if (thrown instanceof CheckoutError) {
      log(`[${requestId}] ${thrown.code}: ${thrown.message}`)
    } else {
      // The customer gets a generic sentence; the detail goes to the log, where
      // `requestId` ties it to the report they will make.
      error(`[${requestId}] ${thrown?.stack ?? String(thrown)}`)
    }
    return sendError(res, requestId, thrown)
  }
}
