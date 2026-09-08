/**
 * Handing a finished order to Stripe.
 *
 * ## Why Checkout, and why the browser has no Stripe code
 *
 * This uses Stripe **Checkout** — a session created here, and a redirect to a
 * page Stripe hosts. The alternative, Stripe Elements, puts a card form on our
 * own page and needs `@stripe/stripe-js` plus a publishable key in the bundle.
 *
 * Checkout means the browser never touches a card number, never loads Stripe's
 * script, and needs no Stripe credential of any kind — not even the publishable
 * one. Our page's job is `window.location.assign(url)`. That is a much smaller
 * surface to get wrong, and it moves PCI scope onto Stripe rather than onto a
 * bakery's website.
 *
 * ## The amount is not negotiable
 *
 * The session is built from the totals this function computed from the
 * catalogue. Before it is created, the line items are added up and checked
 * against the order's `totalCents`; a mismatch throws rather than charging
 * anybody, because the two numbers disagreeing means one of them is wrong and
 * there is no way to tell which from in here.
 *
 * ## No shipping address, ever
 *
 * `shipping_address_collection` is deliberately absent. Stripe collects a
 * shipping address only when asked to, and this bakery is pickup-only — asking
 * for one would be a form field with nowhere to send anything.
 */

import Stripe from 'stripe'

import { LIMITS } from './config.js'

/*
 * No `apiVersion` is pinned here on purpose. The SDK defaults to the version it
 * was built and tested against, and `stripe` is pinned in package.json, so the
 * pairing is already fixed by the lockfile. Naming a version string as well
 * gives two places to be wrong, and a mistyped one fails at request time rather
 * than at build time.
 */
let client = null

function stripeClient(config) {
  client ??= new Stripe(config.stripeSecretKey, { maxNetworkRetries: 2 })
  return client
}

/** Whether card payment is available at all. The server decides this, not the browser. */
export const stripeConfigured = (config) =>
  config.stripeSecretKey.length > 0 && config.siteUrl.length > 0

/** What a customer sees under the product name on Stripe's page. */
function describeLine(line) {
  const parts = []
  if (line.variantLabel !== undefined) parts.push(line.variantLabel)
  if (line.flavourLabel !== undefined) parts.push(line.flavourLabel)
  if (line.message !== undefined) parts.push(`“${line.message}”`)
  return parts.length > 0 ? parts.join(' · ') : undefined
}

/**
 * The order, as Stripe line items.
 *
 * The pickup fee and any tax become their own lines rather than being folded
 * into a product's price, so the Stripe page, the confirmation email and the
 * order record all break the total down the same way.
 */
function buildLineItems(currency, lines, totals) {
  const items = lines.map((line) => {
    const description = describeLine(line)

    return {
      quantity: line.quantity,
      price_data: {
        currency,
        unit_amount: line.unitPriceCents,
        product_data: {
          name: line.productName,
          ...(description === undefined ? {} : { description }),
        },
      },
    }
  })

  if (totals.pickupFeeCents > 0) {
    items.push({
      quantity: 1,
      price_data: {
        currency,
        unit_amount: totals.pickupFeeCents,
        product_data: { name: 'Pickup fee' },
      },
    })
  }

  if (totals.taxCents > 0) {
    items.push({
      quantity: 1,
      price_data: { currency, unit_amount: totals.taxCents, product_data: { name: 'Tax' } },
    })
  }

  return items
}

const sumOf = (items) =>
  items.reduce((total, item) => total + item.price_data.unit_amount * item.quantity, 0)

/**
 * Creates a Checkout session for an order that already exists.
 *
 * Called after the order is committed, never before: if Stripe is reachable and
 * our database is not, the customer must not end up on a payment page for an
 * order nobody recorded.
 */
export async function createCheckoutSession(config, { order, lines, totals, customer }) {
  const currency = totals.currency.toLowerCase()
  const items = buildLineItems(currency, lines, totals)
  const itemTotal = sumOf(items)

  if (itemTotal !== totals.totalCents) {
    throw new Error(
      `Refusing to create a payment: line items add up to ${String(itemTotal)} but the order total is ${String(totals.totalCents)}.`,
    )
  }

  const confirmationParams = `order=${encodeURIComponent(order.orderNumber)}&t=${encodeURIComponent(order.accessToken)}`

  const session = await stripeClient(config).checkout.sessions.create({
    mode: 'payment',
    line_items: items,
    currency,
    customer_email: customer.email,
    /*
     * Both of these carry the order id so the webhook can find the order
     * without depending on anything we managed to write afterwards. The
     * payment-intent copy matters for `charge.refunded`, which arrives with no
     * session attached at all.
     */
    client_reference_id: order.orderId,
    metadata: { orderId: order.orderId, orderNumber: order.orderNumber },
    payment_intent_data: {
      metadata: { orderId: order.orderId, orderNumber: order.orderNumber },
      description: `Urja's Bakehouse order ${order.orderNumber}`,
    },
    expires_at: Math.floor(Date.now() / 1000) + LIMITS.checkoutSessionMinutes * 60,
    /*
     * Neither of these is proof of anything. The success page reads the order
     * back from the database and shows whatever state the **webhook** has put
     * it in; a customer who edits this URL, or who never arrives at it at all,
     * changes nothing about whether the order is paid.
     */
    success_url: `${config.siteUrl}/checkout/processing?${confirmationParams}`,
    cancel_url: `${config.siteUrl}/checkout/payment-failed?${confirmationParams}&reason=cancelled`,
    submit_type: 'pay',
    locale: 'en',
  })

  return {
    id: session.id,
    url: session.url,
    expiresAt: new Date(session.expires_at * 1000).toISOString(),
  }
}
