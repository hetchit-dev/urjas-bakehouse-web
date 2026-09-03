/**
 * Access to build-time environment variables.
 *
 * Values are read lazily through `requireEnv` so that a missing variable fails
 * loudly at the point of use, with a message naming the variable and pointing
 * at the setup guide — rather than silently producing `undefined` deep inside a
 * request. Nothing here throws at import time, so the app still boots with an
 * unconfigured backend (which is the state during Phase 0).
 *
 * Only public identifiers belong in `VITE_*` variables. See docs/APPWRITE_SETUP.md §12.
 */

export class MissingEnvError extends Error {
  constructor(name: string) {
    super(
      `Missing environment variable ${name}. Copy .env.example to .env.local and fill it in — ` +
        `see docs/APPWRITE_SETUP.md for where each value comes from.`,
    )
    this.name = 'MissingEnvError'
  }
}

/**
 * Drops an index signature from a type's keys.
 *
 * `keyof ImportMetaEnv` cannot be used to constrain a variable name: Vite's own
 * declaration carries `[key: string]: any`, and because interfaces merge, that
 * signature widens `keyof` to `string` — so every misspelling would typecheck
 * and silently read `undefined`. Remapping the keys and rejecting the ones a
 * bare `string` or `number` is assignable to leaves exactly the names declared
 * in `src/vite-env.d.ts`.
 */
type DeclaredKeys<T> = keyof {
  [K in keyof T as string extends K ? never : number extends K ? never : K]: T[K]
}

/** Every environment variable name the application is allowed to read. */
export type EnvName = DeclaredKeys<ImportMetaEnv>

/**
 * That same index signature makes a dynamic lookup produce `any`. Narrowing to
 * `unknown` here keeps the lookup dynamic without letting `any` leak into
 * callers.
 */
function readRaw(name: EnvName): unknown {
  return (import.meta.env as Record<string, unknown>)[name as string]
}

/** Reads a required variable, throwing a descriptive error when it is absent. */
export function requireEnv(name: EnvName): string {
  const value = readRaw(name)
  if (typeof value !== 'string' || value.length === 0) {
    throw new MissingEnvError(String(name))
  }
  return value
}

/** Reads an optional variable, falling back to the supplied default. */
export function optionalEnv(name: EnvName, fallback: string): string {
  const value = readRaw(name)
  return typeof value === 'string' && value.length > 0 ? value : fallback
}

export const env = {
  siteUrl: optionalEnv('VITE_SITE_URL', 'http://localhost:5173'),
  currency: optionalEnv('VITE_CURRENCY', 'CAD'),
  paymentsEnabled: optionalEnv('VITE_ENABLE_PAYMENTS', 'false') === 'true',
  isDev: import.meta.env.DEV,
  isProd: import.meta.env.PROD,
} as const
