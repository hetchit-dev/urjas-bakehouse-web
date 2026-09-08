/**
 * `stripe-webhook` — the only route by which an order becomes paid.
 *
 * ## Why the redirect is not proof
 *
 * When a customer finishes paying, Stripe sends their browser to our
 * `success_url`. That URL proves one thing: a browser followed a link. It can
 * be typed by hand, shared, replayed, or bookmarked and revisited next week —
 * and a customer who abandons payment can still arrive at it. Meanwhile a
 * customer whose payment succeeded may never arrive at all, because they closed
 * the tab.
 *
 * So the redirect changes nothing. This function does. It receives a
 * server-to-server delivery from Stripe, verifies the signature against a
 * shared secret nobody else has, and only then writes anything. The
 * confirmation page reads back whatever state this function has left, which is
 * why it is honest whether the customer arrives in two seconds or two days.
 *
 * ## Why it must be idempotent
 *
 * Stripe retries any delivery that does not answer 2xx, with backoff, for up to
 * three days — and may deliver the same event more than once even when nothing
 * failed. So "I have seen this event" is the normal case, not an edge one.
 *
 * The event id is **claimed** in `webhook_events` before any work starts.
 * `createRow` with an explicit row id is exclusive in Appwrite, so the second
 * delivery loses the race and returns 200 without touching an order. If the
 * work then fails, the claim is deleted again so that Stripe's next retry can
 * do it properly — a claim is a lock, not a receipt.
 *
 * ## Answering 200 to things we ignore
 *
 * An event type with no handler is answered 200, not 404. A non-2xx tells
 * Stripe to retry, and retrying something nobody will ever act on just fills
 * the dashboard with failures that mean nothing.
 */

import { createHash } from 'node:crypto'

import { Client, TablesDB } from 'node-appwrite'
import Stripe from 'stripe'

import { readConfig } from './config.js'
import {
  findOrderById,
  findOrderByPaymentIntent,
  markFailed,
  markPaid,
  markProcessing,
  markRefunded,
  releaseStock,
} from './orders.js'

/**
 * Appwrite row ids allow 36 characters; a Stripe event id is comfortably
 * shorter today but its format is Stripe's to change. Hashing removes the
 * question entirely and still gives one row per event. The full id is stored in
 * a column, so an event is still findable by the id in Stripe's dashboard.
 */
const claimIdFor = (eventId) => createHash('sha256').update(eventId).digest('hex').slice(0, 32)

/**
 * The exact bytes Stripe signed.
 *
 * Signature verification is over the raw body. Anything that parses and
 * re-serialises it — even `JSON.parse` followed by `JSON.stringify` — changes
 * key order or whitespace and every signature fails, in a way that looks
 * exactly like a wrong secret.
 */
function rawBody(req) {
  if (req.bodyBinary !== undefined && req.bodyBinary !== null) return Buffer.from(req.bodyBinary)
  if (typeof req.bodyRaw === 'string' && req.bodyRaw.length > 0) return req.bodyRaw
  return typeof req.bodyText === 'string' ? req.bodyText : ''
}

const orderIdFrom = (object) =>
  object.client_reference_id ?? object.metadata?.orderId ?? undefined

/** `payment_intent` is an id on a webhook payload, or an object if ever expanded. */
const idOf = (value) =>
  typeof value === 'string' ? value : typeof value?.id === 'string' ? value.id : undefined

/**
 * Best-effort lookup of the charge behind a payment.
 *
 * Wanted for the admin order screen and for issuing a refund without hunting
 * through the Stripe dashboard. Not worth failing a delivery over: if this call
 * fails, the order is still marked paid and the charge id simply arrives later
 * with `charge.refunded`, or never.
 */
async function chargeIdFor(stripe, paymentIntentId, log) {
  if (paymentIntentId === undefined) return undefined

  try {
    const intent = await stripe.paymentIntents.retrieve(paymentIntentId)
    return idOf(intent.latest_charge)
  } catch (error) {
    log(`could not read the charge for ${paymentIntentId}: ${error?.message ?? String(error)}`)
    return undefined
  }
}

/* -------------------------------------------------------------------------- */
/*  Handlers                                                                  */
/* -------------------------------------------------------------------------- */

async function handleSessionCompleted(context, session) {
  const { tables, config, stripe, log } = context
  const orderId = orderIdFrom(session)
  if (orderId === undefined) return { note: 'no order id on the session' }

  const order = await findOrderById(tables, config, orderId)
  if (order === undefined) return { note: `no order ${orderId}` }

  /*
   * `payment_status`, not the event name. `checkout.session.completed` fires
   * when the customer finishes the flow, which for a delayed payment method is
   * before any money has moved. Treating "completed" as "paid" would confirm
   * orders that may still fail.
   */
  if (session.payment_status !== 'paid' && session.payment_status !== 'no_payment_required') {
    return { orderId, note: await markProcessing(tables, config, order) }
  }

  const paymentIntentId = idOf(session.payment_intent)
  const chargeId = await chargeIdFor(stripe, paymentIntentId, log)

  return {
    orderId,
    note: await markPaid(tables, config, order, {
      ...(paymentIntentId === undefined ? {} : { paymentIntentId }),
      ...(chargeId === undefined ? {} : { chargeId }),
    }),
  }
}

async function handleSessionExpired(context, session) {
  const { tables, config } = context
  const orderId = orderIdFrom(session)
  if (orderId === undefined) return { note: 'no order id on the session' }

  const order = await findOrderById(tables, config, orderId)
  if (order === undefined) return { note: `no order ${orderId}` }

  return { orderId, note: await releaseStock(tables, config, order, 'checkout session expired') }
}

async function handleAsyncFailed(context, session) {
  const { tables, config } = context
  const orderId = orderIdFrom(session)
  if (orderId === undefined) return { note: 'no order id on the session' }

  const order = await findOrderById(tables, config, orderId)
  if (order === undefined) return { note: `no order ${orderId}` }

  return { orderId, note: await markFailed(tables, config, order) }
}

async function handlePaymentFailed(context, intent) {
  const { tables, config } = context
  const orderId = orderIdFrom(intent)

  const order =
    orderId === undefined
      ? await findOrderByPaymentIntent(tables, config, intent.id)
      : await findOrderById(tables, config, orderId)

  if (order === undefined) return { note: `no order for ${intent.id}` }

  return { orderId: order.$id, note: await markFailed(tables, config, order) }
}

async function handleRefund(context, charge) {
  const { tables, config } = context
  const paymentIntentId = idOf(charge.payment_intent)
  const orderId = orderIdFrom(charge)

  const order =
    orderId !== undefined
      ? await findOrderById(tables, config, orderId)
      : paymentIntentId === undefined
        ? undefined
        : await findOrderByPaymentIntent(tables, config, paymentIntentId)

  if (order === undefined) return { note: `no order for charge ${charge.id}` }

  return {
    orderId: order.$id,
    note: await markRefunded(tables, config, order, {
      chargeId: charge.id,
      fullyRefunded: charge.amount_refunded >= charge.amount,
    }),
  }
}

const HANDLERS = {
  'checkout.session.completed': handleSessionCompleted,
  'checkout.session.async_payment_succeeded': handleSessionCompleted,
  'checkout.session.async_payment_failed': handleAsyncFailed,
  'checkout.session.expired': handleSessionExpired,
  'payment_intent.payment_failed': handlePaymentFailed,
  'charge.refunded': handleRefund,
}

/* -------------------------------------------------------------------------- */
/*  Entry point                                                               */
/* -------------------------------------------------------------------------- */

export default async ({ req, res, log, error }) => {
  const { config, missing } = readConfig(process.env)
  const path = (req.path ?? '/').replace(/\/+$/, '') || '/'

  if (path === '/health' && req.method === 'GET') {
    return res.json({ ok: missing.length === 0, missing, database: config.databaseId })
  }

  if (missing.length > 0) {
    error(`not configured; missing ${missing.join(', ')}`)
    // 500 so Stripe retries: the event is real and we are the broken part.
    return res.json({ ok: false, error: 'misconfigured' }, 500)
  }

  const signature = req.headers?.['stripe-signature']
  if (typeof signature !== 'string' || signature.length === 0) {
    /*
     * 400, and Stripe will not retry — correctly. Anything arriving here
     * without a signature is not Stripe.
     */
    return res.json({ ok: false, error: 'missing signature' }, 400)
  }

  const stripe = new Stripe(config.stripeSecretKey, { maxNetworkRetries: 2 })

  let event
  try {
    event = await stripe.webhooks.constructEventAsync(
      rawBody(req),
      signature,
      config.stripeWebhookSecret,
    )
  } catch (thrown) {
    /*
     * A bad signature is not an outage, it is a forgery or a mismatched
     * secret — the two look identical from in here and both mean "do not act on
     * this". 400 rather than 500, so Stripe stops rather than retrying a
     * message we will never accept.
     */
    error(`signature rejected: ${thrown?.message ?? String(thrown)}`)
    return res.json({ ok: false, error: 'invalid signature' }, 400)
  }

  const handler = HANDLERS[event.type]
  if (handler === undefined) {
    log(`ignoring ${event.type}`)
    return res.json({ ok: true, ignored: event.type })
  }

  const tables = new TablesDB(
    new Client().setEndpoint(config.endpoint).setProject(config.projectId).setKey(config.apiKey),
  )

  const claimId = claimIdFor(event.id)

  try {
    await tables.createRow({
      databaseId: config.databaseId,
      tableId: config.tables.webhookEvents,
      rowId: claimId,
      data: {
        eventId: event.id,
        type: event.type,
        status: 'processing',
        receivedAt: new Date().toISOString(),
      },
    })
  } catch (thrown) {
    if (thrown?.code === 409) {
      log(`${event.id} (${event.type}) already handled`)
      return res.json({ ok: true, duplicate: true })
    }
    throw thrown
  }

  try {
    const result = await handler({ tables, config, stripe, log }, event.data.object)

    await tables.updateRow({
      databaseId: config.databaseId,
      tableId: config.tables.webhookEvents,
      rowId: claimId,
      data: {
        status: 'done',
        ...(result.orderId === undefined ? {} : { orderId: result.orderId }),
        note: (result.note ?? '').slice(0, 500),
      },
    })

    log(`${event.type}: ${result.note ?? 'handled'}`)
    return res.json({ ok: true })
  } catch (thrown) {
    /*
     * The claim is a lock, not a receipt. Releasing it means Stripe's next
     * retry gets to try again rather than being told this was already handled —
     * which, for a payment that never got recorded, would be the worst possible
     * outcome.
     */
    await tables
      .deleteRow({
        databaseId: config.databaseId,
        tableId: config.tables.webhookEvents,
        rowId: claimId,
      })
      .catch(() => undefined)

    error(`${event.type} (${event.id}) failed: ${thrown?.stack ?? String(thrown)}`)
    return res.json({ ok: false, error: 'processing failed' }, 500)
  }
}
