/**
 * `create-order` — the server-authoritative checkout for Urja's Bakehouse.
 *
 * Two routes, one pricing engine:
 *
 *   POST /checkout/quote  — prices a basket. Writes nothing.
 *   POST /checkout/order  — prices a basket and creates a pending order.
 *   POST /checkout/lookup — reads an order back, for the confirmation screens.
 *   POST /checkout/pay    — a fresh payment session for an unpaid order.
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

import { loadCatalogue, loadPickupSlots, loadSettings } from './catalog.js'
import { readConfig } from './config.js'
import { CheckoutError, ERROR_CODES, newRequestId, sendError, sendOk } from './http.js'
import { resolveIdentity } from './identity.js'
import { parseOrderReference, parseOrderRequest, parseQuoteRequest } from './input.js'
import { canRetryPayment, linesForPayment, loadOrder, projectOrder, totalsOf } from './lookup.js'
import {
  ReservationConflict,
  createPendingOrder,
  findOrderByIdempotencyKey,
  matchesRequester,
} from './orders.js'
import { createCheckoutSession, stripeConfigured } from './stripe.js'
import { resolvePickup } from './pickup.js'
import { priceBasket } from './pricing.js'

/** The bakehouse's own calendar, for order numbering. */
const TIME_ZONE = process.env.ORDER_TIMEZONE ?? 'America/Toronto'

/**
 * How this order can be paid for, and for how much.
 *
 * **The server decides whether card payment exists**, by looking at its own
 * configuration — not a `VITE_` flag the browser could flip. With no Stripe key
 * set, `provider` is `null` and the only method is paying at the counter; the
 * checkout page renders from this rather than from a build-time constant, so
 * turning payments on is a function variable and a redeploy of nothing.
 *
 * `checkoutUrl` is where the customer is sent to pay. It is absent on a quote,
 * because no session exists until there is an order to attach it to.
 */
const paymentBlock = (config, totals, extra = {}) => ({
  required: totals.totalCents > 0,
  provider: stripeConfigured(config) ? 'stripe' : null,
  method: stripeConfigured(config) ? 'stripe' : 'pay_at_pickup',
  amountCents: totals.totalCents,
  currency: totals.currency,
  checkoutUrl: null,
  ...extra,
})

/** Drops the internal bookkeeping `priceBasket` carries on a line. */
const publicLine = ({ stockTracked: _stockTracked, ...line }) => line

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
  const [{ settings, priced }, slots] = await Promise.all([
    priceRequest(tables, config, request.lines),
    loadPickupSlots(tables, config),
  ])

  return {
    lines: priced.lines.map(publicLine),
    rejected: priced.rejected,
    totals: priced.totals,
    /** True when this basket could be ordered exactly as it stands. */
    fulfillable: priced.rejected.length === 0 && priced.lines.length > 0,
    pickup: {
      leadTimeHours: settings.leadTimeHours ?? 48,
      ...(settings.pickupLocation.length > 0 ? { location: settings.pickupLocation } : {}),
      /*
       * Empty when the bakehouse publishes no windows, which is a normal state
       * and not a failure — the form then asks for a date and time instead.
       */
      slots,
    },
    payment: paymentBlock(config, priced.totals),
  }
}

/* -------------------------------------------------------------------------- */
/*  POST /checkout/order                                                      */
/* -------------------------------------------------------------------------- */

/**
 * Attaches a Stripe Checkout session to an order that already exists.
 *
 * Deliberately after the commit, never before. If Stripe is reachable and our
 * database is not, a customer must not end up on a payment page for an order
 * nobody recorded — a charge with no order behind it is the one failure that
 * cannot be cleaned up from a log file.
 *
 * A failure here therefore does **not** fail the request. The order is real and
 * the stock is held; the customer is sent to the payment-failure screen, where
 * "Try payment again" creates a fresh session against the same order.
 */
async function attachPayment(tables, config, { order, lines, totals, customer }, log) {
  try {
    const session = await createCheckoutSession(config, { order, lines, totals, customer })

    /*
     * Stored for support and for the admin queue. Nothing depends on the write
     * succeeding: the webhook finds the order through `client_reference_id`,
     * which travels with the session itself.
     */
    await tables
      .updateRow({
        databaseId: config.databaseId,
        tableId: config.tables.orders,
        rowId: order.orderId,
        data: { stripeCheckoutSessionId: session.id },
      })
      .catch(() => undefined)

    return { checkoutUrl: session.url }
  } catch (error) {
    log(`payment session failed for ${order.orderNumber}: ${error?.message ?? String(error)}`)
    return { checkoutUrl: null, paymentError: 'session_unavailable' }
  }
}

async function handleCreate(tables, config, body, headers, log) {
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
    return describeOrder(config, existing, { reused: true })
  }

  /*
   * The browser may ask for card payment; whether it gets it is the server's
   * call. Asked for when no key is configured, this is a misconfiguration on
   * our side rather than a mistake on theirs, so it is refused loudly instead
   * of quietly downgraded to "pay at the counter" — which would have somebody
   * collect a cake they think they have already paid for.
   */
  const wantsCard = request.paymentMethod === 'stripe'
  if (wantsCard && !stripeConfigured(config)) {
    throw new CheckoutError(
      ERROR_CODES.misconfigured,
      'Card payment is not available right now. Please try again shortly.',
    )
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

  const payment = wantsCard
    ? await attachPayment(
        tables,
        config,
        { order: written, lines: priced.lines, totals: priced.totals, customer: request.customer },
        log,
      )
    : {}

  return {
    orderNumber: written.orderNumber,
    /*
     * The guest's read capability for this one order, put straight into the
     * confirmation URL. A signed-in customer does not need it and gets it
     * anyway, so the browser has one code path rather than two.
     */
    accessToken: written.accessToken,
    reused: written.reused,
    status: wantsCard ? 'pending_payment' : 'confirmed',
    paymentStatus: 'unpaid',
    paymentMethod: request.paymentMethod,
    canRetryPayment: wantsCard,
    totals: priced.totals,
    pickup: {
      date: pickup.pickupDate,
      ...(pickup.pickupWindow === undefined ? {} : { window: pickup.pickupWindow }),
      ...(pickup.pickupLocation === undefined ? {} : { location: pickup.pickupLocation }),
    },
    payment: paymentBlock(config, priced.totals, {
      method: request.paymentMethod,
      ...payment,
    }),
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
function describeOrder(config, row, { reused }) {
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
    orderNumber: row.orderNumber,
    accessToken: row.accessToken ?? '',
    reused,
    status: row.status ?? 'pending_payment',
    paymentStatus: row.paymentStatus ?? 'unpaid',
    paymentMethod: row.paymentMethod ?? null,
    canRetryPayment: canRetryPayment(row),
    totals,
    pickup: {
      date: row.pickupDate,
      ...(row.pickupWindow ? { window: row.pickupWindow } : {}),
      ...(row.pickupLocation ? { location: row.pickupLocation } : {}),
    },
    /*
     * No `checkoutUrl`. The session this order's first attempt created may have
     * expired, and handing back a dead payment link is worse than handing back
     * none: the browser sends the customer to the payment screen, which asks
     * for a fresh session.
     */
    payment: paymentBlock(config, totals, { method: row.paymentMethod ?? 'pay_at_pickup' }),
  }
}

/* -------------------------------------------------------------------------- */
/*  POST /checkout/lookup                                                     */
/* -------------------------------------------------------------------------- */

/**
 * Reads an order back, for the confirmation and payment screens.
 *
 * This is the route that makes "never trust the success redirect" possible.
 * Coming back from Stripe proves only that a browser followed a URL; what the
 * customer is shown comes from the database, in whatever state the **webhook**
 * has put it. A customer who types the success URL by hand sees an unpaid
 * order, because that is what it is.
 */
async function handleLookup(tables, config, body, headers) {
  const request = parseOrderReference(body)
  const identity = await resolveIdentity(config, headers)
  const { order, items } = await loadOrder(tables, config, { ...request, identity })

  return projectOrder(order, items)
}

/* -------------------------------------------------------------------------- */
/*  POST /checkout/pay                                                        */
/* -------------------------------------------------------------------------- */

/**
 * A fresh payment session for an order that is still waiting for one.
 *
 * Needed more often than it sounds: a customer who backs out of Stripe's page,
 * a card that is declined, a session that timed out while they found their
 * wallet. Without this the only way back is to rebuild the basket, and the
 * order they already placed sits pending until it expires.
 *
 * The amount comes from the **order**, not from a fresh look at the catalogue.
 * They have already agreed a price; quietly re-pricing it on the way to the
 * card form would be indefensible whichever direction it moved.
 */
async function handlePay(tables, config, body, headers, log) {
  const request = parseOrderReference(body)
  const identity = await resolveIdentity(config, headers)
  const { order, items } = await loadOrder(tables, config, { ...request, identity })

  if (!stripeConfigured(config)) {
    throw new CheckoutError(
      ERROR_CODES.misconfigured,
      'Card payment is not available right now. Please get in touch and we will sort it out.',
    )
  }

  if (!canRetryPayment(order)) {
    const paid = order.paymentStatus === 'paid'
    throw new CheckoutError(
      ERROR_CODES.conflict,
      paid
        ? 'This order is already paid for. Nothing further is needed.'
        : 'This order is no longer waiting for payment, so it cannot be paid for now. Please place a new order.',
    )
  }

  const totals = totalsOf(order)
  const session = await createCheckoutSession(config, {
    order: {
      orderId: order.$id,
      orderNumber: order.orderNumber,
      accessToken: order.accessToken ?? '',
    },
    lines: linesForPayment(items),
    totals,
    customer: { email: order.email },
  })

  await tables
    .updateRow({
      databaseId: config.databaseId,
      tableId: config.tables.orders,
      rowId: order.$id,
      data: { stripeCheckoutSessionId: session.id },
    })
    .catch(() => undefined)

  log(`new payment session for ${order.orderNumber}`)

  return {
    orderNumber: order.orderNumber,
    payment: paymentBlock(config, totals, {
      method: 'stripe',
      checkoutUrl: session.url,
    }),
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
      /*
       * Whether card payment is switched on, and nothing about the key itself.
       * Useful for confirming a deploy without opening the console; useless to
       * anybody trying to learn a credential.
       */
      payments: stripeConfigured(config) ? 'stripe' : 'pay_at_pickup',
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
      const data = await handleCreate(tables, config, body, req.headers ?? {}, (message) =>
        log(`[${requestId}] ${message}`),
      )
      log(`[${requestId}] order ${data.orderNumber} ${data.reused ? '(reused)' : 'created'} total ${String(data.totals.totalCents)}`)
      return sendOk(res, requestId, data, data.reused ? 200 : 201)
    }

    if (req.method === 'POST' && path === '/checkout/lookup') {
      const data = await handleLookup(tables, config, body, req.headers ?? {})
      log(`[${requestId}] lookup ${data.orderNumber}: ${data.status}/${data.paymentStatus}`)
      return sendOk(res, requestId, data)
    }

    if (req.method === 'POST' && path === '/checkout/pay') {
      const data = await handlePay(tables, config, body, req.headers ?? {}, (message) =>
        log(`[${requestId}] ${message}`),
      )
      return sendOk(res, requestId, data)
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
