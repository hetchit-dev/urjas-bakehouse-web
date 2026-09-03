/// <reference types="vite/client" />

/**
 * Typed environment. Every `VITE_*` variable the app reads must be declared
 * here — `src/lib/env.ts` accepts only these names, so a misspelling is a
 * compile error rather than a silent `undefined`.
 *
 * Every one of these is optional: each read goes through `optionalEnv` with a
 * default matching docs/APPWRITE_SETUP.md, or through `requireEnv`, which
 * throws a message naming the variable. That is what lets the app boot against
 * an unconfigured project.
 *
 * Reminder: everything prefixed `VITE_` is compiled into the bundle and is
 * publicly readable. Secrets never belong here. See docs/APPWRITE_SETUP.md §12.
 */
interface ImportMetaEnv {
  /* Site ------------------------------------------------------------------ */
  readonly VITE_SITE_URL?: string
  readonly VITE_CURRENCY?: string
  readonly VITE_ENABLE_PAYMENTS?: string
  /** `development` forces the invented fixtures; `appwrite` forces the live catalogue. */
  readonly VITE_CATALOG_SOURCE?: string

  /* Appwrite — connection ------------------------------------------------- */
  readonly VITE_APPWRITE_ENDPOINT?: string
  readonly VITE_APPWRITE_PROJECT_ID?: string
  readonly VITE_APPWRITE_DATABASE_ID?: string

  /* Appwrite — table IDs (setup guide §5) --------------------------------- */
  readonly VITE_APPWRITE_COLLECTION_CATEGORIES?: string
  readonly VITE_APPWRITE_COLLECTION_PRODUCTS?: string
  readonly VITE_APPWRITE_COLLECTION_PRODUCT_IMAGES?: string
  readonly VITE_APPWRITE_COLLECTION_CAKE_FLAVOURS?: string
  readonly VITE_APPWRITE_COLLECTION_PRODUCT_FLAVOURS?: string
  readonly VITE_APPWRITE_COLLECTION_PRODUCT_VARIANTS?: string
  readonly VITE_APPWRITE_COLLECTION_ORDERS?: string
  readonly VITE_APPWRITE_COLLECTION_ORDER_ITEMS?: string
  readonly VITE_APPWRITE_COLLECTION_CUSTOMER_PROFILES?: string
  readonly VITE_APPWRITE_COLLECTION_ADDRESSES?: string
  readonly VITE_APPWRITE_COLLECTION_PICKUP_SLOTS?: string
  readonly VITE_APPWRITE_COLLECTION_TESTIMONIALS?: string
  readonly VITE_APPWRITE_COLLECTION_CONTENT_BLOCKS?: string
  readonly VITE_APPWRITE_COLLECTION_PAGES?: string
  readonly VITE_APPWRITE_COLLECTION_SITE_SETTINGS?: string
  readonly VITE_APPWRITE_COLLECTION_CONTACT_MESSAGES?: string

  /* Appwrite — storage (setup guide §7) ----------------------------------- */
  /** The single storage bucket. The three role IDs below fall back to it. */
  readonly VITE_APPWRITE_BUCKET_MEDIA?: string
  readonly VITE_APPWRITE_BUCKET_PRODUCT_IMAGES?: string
  readonly VITE_APPWRITE_BUCKET_CONTENT_IMAGES?: string
  readonly VITE_APPWRITE_BUCKET_BRAND_ASSETS?: string

  /* Appwrite — team and functions ----------------------------------------- */
  readonly VITE_APPWRITE_TEAM_ADMINS?: string
  /** "true" only on a plan that allows image transformations. See config.ts. */
  readonly VITE_APPWRITE_IMAGE_TRANSFORMS?: string
  readonly VITE_APPWRITE_FUNCTION_CREATE_ORDER?: string

  /* Stripe — publishable key only, deferred to the Stripe phase ------------ */
  readonly VITE_STRIPE_PUBLISHABLE_KEY?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
