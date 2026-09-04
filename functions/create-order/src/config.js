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
    },
    missing,
  }
}

export { TABLE_ENV_KEYS }
