/**
 * The webhook's environment.
 *
 * Two secrets live here and nowhere else: the Stripe **secret key** and the
 * **webhook signing secret**. Neither is ever prefixed `VITE_`, put in
 * `.env.local`, or returned by any route — including `/health`, which reports
 * whether each is set and never what it is set to.
 *
 * The signing secret is the more interesting of the two. It is not an
 * authentication credential for calling Stripe; it is the shared secret that
 * lets this function tell a real Stripe delivery from anybody on the internet
 * who has read our documentation and knows the URL. Without it, marking orders
 * paid would be a public endpoint.
 */

const TABLE_DEFAULTS = {
  products: 'products',
  productVariants: 'product_variants',
  orders: 'orders',
  orderItems: 'order_items',
  webhookEvents: 'webhook_events',
}

const TABLE_ENV_KEYS = {
  products: 'PRODUCTS_TABLE_ID',
  productVariants: 'PRODUCT_VARIANTS_TABLE_ID',
  orders: 'ORDERS_TABLE_ID',
  orderItems: 'ORDER_ITEMS_TABLE_ID',
  webhookEvents: 'WEBHOOK_EVENTS_TABLE_ID',
}

export const LIMITS = {
  transactionTtlSeconds: 60,
  /** Items on one order. More than this is not an order, it is a mistake. */
  maxOrderItems: 100,
}

function pick(env, key, fallback) {
  const value = env[key]
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : fallback
}

export function readConfig(env) {
  const endpoint = pick(env, 'APPWRITE_FUNCTION_API_ENDPOINT', pick(env, 'APPWRITE_ENDPOINT', ''))
  const projectId = pick(env, 'APPWRITE_FUNCTION_PROJECT_ID', pick(env, 'APPWRITE_PROJECT_ID', ''))
  const apiKey = pick(env, 'APPWRITE_API_KEY', '')

  const tables = {}
  for (const [name, fallback] of Object.entries(TABLE_DEFAULTS)) {
    tables[name] = pick(env, TABLE_ENV_KEYS[name], fallback)
  }

  const config = {
    endpoint,
    projectId,
    apiKey,
    databaseId: pick(env, 'APPWRITE_DATABASE_ID', 'bakehouse'),
    tables,
    stripeSecretKey: pick(env, 'STRIPE_SECRET_KEY', ''),
    stripeWebhookSecret: pick(env, 'STRIPE_WEBHOOK_SECRET', ''),
  }

  const missing = []
  if (endpoint.length === 0) missing.push('APPWRITE_FUNCTION_API_ENDPOINT')
  if (projectId.length === 0) missing.push('APPWRITE_FUNCTION_PROJECT_ID')
  if (apiKey.length === 0) missing.push('APPWRITE_API_KEY')
  if (config.stripeSecretKey.length === 0) missing.push('STRIPE_SECRET_KEY')
  if (config.stripeWebhookSecret.length === 0) missing.push('STRIPE_WEBHOOK_SECRET')

  return { config, missing }
}
