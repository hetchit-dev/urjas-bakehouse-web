/// <reference types="vite/client" />

/**
 * Typed environment. Every `VITE_*` variable the app reads must be declared
 * here so a missing or misspelled variable is a compile error.
 *
 * Reminder: everything prefixed `VITE_` is compiled into the bundle and is
 * publicly readable. Secrets never belong here. See docs/APPWRITE_SETUP.md §12.
 */
interface ImportMetaEnv {
  readonly VITE_SITE_URL?: string
  readonly VITE_CURRENCY?: string
  readonly VITE_ENABLE_PAYMENTS?: string

  readonly VITE_APPWRITE_ENDPOINT?: string
  readonly VITE_APPWRITE_PROJECT_ID?: string
  readonly VITE_APPWRITE_DATABASE_ID?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
