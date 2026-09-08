/**
 * Everything the function reads from its environment, in one place.
 *
 * Appwrite injects `APPWRITE_FUNCTION_API_ENDPOINT` and
 * `APPWRITE_FUNCTION_PROJECT_ID` into every execution. The API key and the
 * table ids are set by hand — Functions → create-order → Settings →
 * Environment variables. See docs/APPWRITE_SETUP.md §11.1.
 *
 * The API key is the credential that lets this function bypass table
 * permissions and write an order that no browser session is allowed to write.
 * It exists **only** here. It is never prefixed `VITE_`, never placed in
 * `.env.local`, and never returned in a response — including the health route,
 * which reports whether each variable is set and never what it is set to.
 */

/** Table ids, each overridable so a differently-provisioned project still works. */
const TABLE_DEFAULTS = {
  products: 'products',
  productVariants: 'product_variants',
  productFlavours: 'product_flavours',
  cakeFlavours: 'cake_flavours',
  productImages: 'product_images',
  orders: 'orders',
  webhookEvents: 'webhook_events',
  orderItems: 'order_items',
  pickupSlots: 'pickup_slots',
  siteSettings: 'site_settings',
  counters: 'counters',
}

const TABLE_ENV_KEYS = {
  products: 'PRODUCTS_TABLE_ID',
  productVariants: 'PRODUCT_VARIANTS_TABLE_ID',
  productFlavours: 'PRODUCT_FLAVOURS_TABLE_ID',
  cakeFlavours: 'CAKE_FLAVOURS_TABLE_ID',
  productImages: 'PRODUCT_IMAGES_TABLE_ID',
  orders: 'ORDERS_TABLE_ID',
  webhookEvents: 'WEBHOOK_EVENTS_TABLE_ID',
  orderItems: 'ORDER_ITEMS_TABLE_ID',
  pickupSlots: 'PICKUP_SLOTS_TABLE_ID',
  siteSettings: 'SITE_SETTINGS_TABLE_ID',
  counters: 'COUNTERS_TABLE_ID',
}

/**
 * Limits that bound one request.
 *
 * They are here rather than inline so the numbers a customer can hit are
 * visible together, and so the cart's own cap (99 per line, 100 lines) and the
 * server's cannot drift apart silently — the server's are the same or tighter.
 */
export const LIMITS = {
  maxLines: 50,
  maxQuantityPerLine: 99,
  maxItemsPerOrder: 200,
  maxMessageLength: 200,
  /** Beyond a year out is a typo, not a booking. */
  maxPickupDaysAhead: 365,
  /** Used when `site_settings` has no row yet. */
  defaultLeadTimeHours: 48,
  /** Attempts to claim an unused order number before giving up. */
  orderNumberAttempts: 5,
  /** Seconds. Long enough for a slow write, short enough to release locks. */
  transactionTtlSeconds: 60,
  /**
   * How long a Stripe Checkout session — and therefore the stock it is holding
   * — stays alive.
   *
   * Stripe permits 30 minutes to 24 hours. An hour is chosen against the
   * bakehouse's interest deliberately: the whole time a session is open, that
   * cake is off the shelf for everybody else. Twenty-four hours of held stock
   * for somebody who wandered off mid-payment would quietly close the shop.
   */
  checkoutSessionMinutes: 60,
  /** Upcoming pickup slots offered at checkout. */
  maxPickupSlots: 60,
}

function pick(env, key, fallback) {
  const value = env[key]
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : fallback
}

/**
 * Reads and checks the environment.
 *
 * Returns `{ config, missing }` rather than throwing, so the health route can
 * report a misconfiguration as data and the request routes can answer 500 with
 * a message that names the missing variable instead of failing later inside an
 * SDK call.
 */
export function readConfig(env) {
  const endpoint = pick(env, 'APPWRITE_FUNCTION_API_ENDPOINT', pick(env, 'APPWRITE_ENDPOINT', ''))
  const projectId = pick(env, 'APPWRITE_FUNCTION_PROJECT_ID', pick(env, 'APPWRITE_PROJECT_ID', ''))
  const apiKey = pick(env, 'APPWRITE_API_KEY', '')
  const databaseId = pick(env, 'APPWRITE_DATABASE_ID', 'bakehouse')

  const tables = {}
  for (const [name, fallback] of Object.entries(TABLE_DEFAULTS)) {
    tables[name] = pick(env, TABLE_ENV_KEYS[name], fallback)
  }

  const missing = []
  if (endpoint.length === 0) missing.push('APPWRITE_FUNCTION_API_ENDPOINT')
  if (projectId.length === 0) missing.push('APPWRITE_FUNCTION_PROJECT_ID')
  if (apiKey.length === 0) missing.push('APPWRITE_API_KEY')

  return {
    config: {
      endpoint,
      projectId,
      apiKey,
      databaseId,
      tables,
      /** ISO 4217, upper case. Stamped on every order so a later change cannot rewrite one. */
      currency: pick(env, 'ORDER_CURRENCY', 'CAD').toUpperCase(),

      /*
       * The Stripe **secret** key. It lives here and in the webhook function's
       * environment, and nowhere else — never in a `VITE_` variable, never in
       * `.env.local`, never in the repository. With Stripe Checkout the browser
       * needs no Stripe credential at all, not even the publishable one: the
       * server creates a session and hands back a URL to redirect to.
       *
       * Its absence is not a misconfiguration. Unset simply means card payment
       * is off and orders are settled at the counter, which is a working shop.
       * That is why it is not in `missing` below.
       */
      stripeSecretKey: pick(env, 'STRIPE_SECRET_KEY', ''),

      /*
       * Where Stripe sends the customer back to. Must be an absolute URL on the
       * real site; Stripe rejects a relative one, and getting it wrong strands
       * people on a payment page with no way home. Card payment is treated as
       * unconfigured without it, rather than creating sessions nobody can
       * return from.
       */
      siteUrl: pick(env, 'SITE_URL', '').replace(/\/+$/, ''),
    },
    missing,
  }
}

export { TABLE_ENV_KEYS }
