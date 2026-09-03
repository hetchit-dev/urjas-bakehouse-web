/**
 * Centralised Appwrite configuration.
 *
 * Every Appwrite identifier the application uses is read here, from environment
 * variables, and nowhere else. No component, repository or service may contain
 * a literal database, table or bucket ID.
 *
 * ## What may live in a VITE_ variable
 *
 * Anything prefixed `VITE_` is compiled into the JavaScript bundle and is
 * readable by anyone who opens the site. Only public identifiers belong here:
 * the endpoint, the project ID, and resource IDs — none of which grant access
 * on their own, because access is decided by Appwrite's permissions.
 *
 * A privileged **API key** must never appear in this file, in `.env.local`, or
 * in any `VITE_` variable. It belongs in an Appwrite Function's environment.
 * See docs/APPWRITE_SETUP.md §10 and §12.
 */

import { optionalEnv } from '@/lib/env'

/**
 * Table IDs.
 *
 * Appwrite 1.8 renamed Collections to **Tables** and Documents to **Rows**; the
 * SDK exposes this as `TablesDB`. These are the same resources the console may
 * still label "Collections" depending on version — the IDs are identical either
 * way.
 */
export interface AppwriteTableIds {
  categories: string
  products: string
  productImages: string
  cakeFlavours: string
  productFlavours: string
  productVariants: string
  orders: string
  orderItems: string
  customerProfiles: string
  addresses: string
  pickupSlots: string
  testimonials: string
  contentBlocks: string
  pages: string
  siteSettings: string
  contactMessages: string
}

/**
 * Storage bucket ids, one per logical role.
 *
 * The Appwrite Cloud free plan allows a single bucket per project, so all three
 * roles resolve to `media` by default. They stay separate names here because
 * that is the seam: on a plan that allows more buckets, setting the three
 * VITE_APPWRITE_BUCKET_* variables splits the storage without touching a single
 * component. Until then, roles are distinguished by a file-id prefix
 * (`prod-`, `cont-`, `brand-`) — see docs/APPWRITE_SETUP.md §7.
 */
export interface AppwriteBucketIds {
  /** The bucket everything is stored in unless a role is overridden. */
  media: string
  productImages: string
  contentImages: string
  brandAssets: string
}

export interface AppwriteConfig {
  endpoint: string
  projectId: string
  databaseId: string
  tables: AppwriteTableIds
  buckets: AppwriteBucketIds
  adminTeamId: string
  /** Whether the plan allows Appwrite's `/preview` image transformations. */
  imageTransforms: boolean
  functions: {
    createOrder: string
  }
}

/**
 * Defaults match the IDs in docs/APPWRITE_SETUP.md.
 *
 * They are fallbacks, not secrets: following that guide produces exactly these
 * IDs, so a correctly provisioned project works without listing sixteen table
 * IDs in every environment. Setting the variable always wins, which is what
 * makes a differently-named project possible.
 */
/**
 * The one bucket. Read once so the three role ids below can fall back to it.
 */
const mediaBucketId = optionalEnv('VITE_APPWRITE_BUCKET_MEDIA', 'bakehouse-media')

export const appwriteConfig: AppwriteConfig = {
  endpoint: optionalEnv('VITE_APPWRITE_ENDPOINT', ''),
  projectId: optionalEnv('VITE_APPWRITE_PROJECT_ID', ''),
  databaseId: optionalEnv('VITE_APPWRITE_DATABASE_ID', 'bakehouse'),

  tables: {
    categories: optionalEnv('VITE_APPWRITE_COLLECTION_CATEGORIES', 'categories'),
    products: optionalEnv('VITE_APPWRITE_COLLECTION_PRODUCTS', 'products'),
    productImages: optionalEnv('VITE_APPWRITE_COLLECTION_PRODUCT_IMAGES', 'product_images'),
    cakeFlavours: optionalEnv('VITE_APPWRITE_COLLECTION_CAKE_FLAVOURS', 'cake_flavours'),
    productFlavours: optionalEnv('VITE_APPWRITE_COLLECTION_PRODUCT_FLAVOURS', 'product_flavours'),
    productVariants: optionalEnv('VITE_APPWRITE_COLLECTION_PRODUCT_VARIANTS', 'product_variants'),
    orders: optionalEnv('VITE_APPWRITE_COLLECTION_ORDERS', 'orders'),
    orderItems: optionalEnv('VITE_APPWRITE_COLLECTION_ORDER_ITEMS', 'order_items'),
    customerProfiles: optionalEnv('VITE_APPWRITE_COLLECTION_CUSTOMER_PROFILES', 'customer_profiles'),
    addresses: optionalEnv('VITE_APPWRITE_COLLECTION_ADDRESSES', 'addresses'),
    pickupSlots: optionalEnv('VITE_APPWRITE_COLLECTION_PICKUP_SLOTS', 'pickup_slots'),
    testimonials: optionalEnv('VITE_APPWRITE_COLLECTION_TESTIMONIALS', 'testimonials'),
    contentBlocks: optionalEnv('VITE_APPWRITE_COLLECTION_CONTENT_BLOCKS', 'content_blocks'),
    pages: optionalEnv('VITE_APPWRITE_COLLECTION_PAGES', 'pages'),
    siteSettings: optionalEnv('VITE_APPWRITE_COLLECTION_SITE_SETTINGS', 'site_settings'),
    contactMessages: optionalEnv('VITE_APPWRITE_COLLECTION_CONTACT_MESSAGES', 'contact_messages'),
  },

  buckets: {
    media: mediaBucketId,
    productImages: optionalEnv('VITE_APPWRITE_BUCKET_PRODUCT_IMAGES', mediaBucketId),
    contentImages: optionalEnv('VITE_APPWRITE_BUCKET_CONTENT_IMAGES', mediaBucketId),
    brandAssets: optionalEnv('VITE_APPWRITE_BUCKET_BRAND_ASSETS', mediaBucketId),
  },

  adminTeamId: optionalEnv('VITE_APPWRITE_TEAM_ADMINS', 'admins'),

  /*
   * Appwrite's image transformation endpoint (`/preview`) is a **paid**
   * feature. On the free plan every request to it returns 403
   * `storage_image_transformations_blocked` — verified against this project,
   * with and without a privileged API key, and with no parameters at all. It is
   * the endpoint that is gated, not the resizing.
   *
   * Defaulting this to off is what keeps images working: with it off the app
   * serves files through `/view`, which is unrestricted. Turning it on after an
   * upgrade is a one-line environment change and needs no code.
   */
  imageTransforms: optionalEnv('VITE_APPWRITE_IMAGE_TRANSFORMS', 'false') === 'true',

  functions: {
    createOrder: optionalEnv('VITE_APPWRITE_FUNCTION_CREATE_ORDER', ''),
  },
}

/** The variables that have no sensible default and must be supplied. */
const REQUIRED_VARS = ['VITE_APPWRITE_ENDPOINT', 'VITE_APPWRITE_PROJECT_ID'] as const

export interface ConfigCheckResult {
  configured: boolean
  missing: readonly string[]
}

/**
 * Reports whether Appwrite is usable, without throwing.
 *
 * Callers that can degrade gracefully — the image URL builder, a repository
 * that falls back to fixtures — use this instead of `assertAppwriteConfigured`.
 */
export function checkAppwriteConfig(): ConfigCheckResult {
  const missing = REQUIRED_VARS.filter((name) => optionalEnv(name, '').length === 0)
  return { configured: missing.length === 0, missing }
}

/** True when the endpoint and project ID are both present. */
export function isAppwriteConfigured(): boolean {
  return checkAppwriteConfig().configured
}

export class AppwriteConfigError extends Error {
  readonly missing: readonly string[]

  constructor(missing: readonly string[]) {
    super(
      [
        `Appwrite is not configured. Missing: ${missing.join(', ')}.`,
        '',
        'To fix this:',
        '  1. cp .env.example .env.local',
        '  2. Fill in the values — docs/APPWRITE_SETUP.md §3 says exactly where each one',
        '     is found in the Appwrite console.',
        '  3. Restart the dev server. Vite only reads .env files at startup.',
        '',
        'Reminder: only public identifiers belong in VITE_ variables. A privileged',
        'API key must never be placed in .env.local — it would ship in the bundle.',
      ].join('\n'),
    )
    this.name = 'AppwriteConfigError'
    this.missing = missing
  }
}

/**
 * Throws a descriptive error when Appwrite is not configured.
 *
 * Called by the service accessors, so the failure names the missing variable
 * and the fix, rather than surfacing later as an opaque network error against
 * an empty endpoint.
 */
export function assertAppwriteConfigured(): void {
  const { configured, missing } = checkAppwriteConfig()
  if (!configured) {
    throw new AppwriteConfigError(missing)
  }
}
