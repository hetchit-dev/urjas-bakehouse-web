import { AppwriteException } from 'appwrite'

import { AppwriteConfigError } from './config'

/**
 * Maps Appwrite failures onto a small set the application can act on.
 *
 * Components should branch on these rather than on HTTP codes, so the handling
 * does not have to change if Appwrite's status codes ever do.
 */
export type AppErrorKind =
  | 'unconfigured'
  | 'unauthorized'
  | 'forbidden'
  | 'not_found'
  | 'conflict'
  | 'rate_limited'
  | 'network'
  | 'server'
  | 'unknown'

export interface AppError {
  kind: AppErrorKind
  /** Safe to show a customer. */
  message: string
  /** The underlying failure, for logging. Never rendered in production. */
  cause: unknown
}

const MESSAGES: Record<AppErrorKind, string> = {
  unconfigured: 'The site is not fully configured yet. Please try again shortly.',
  unauthorized: 'Please sign in to continue.',
  forbidden: "You don't have permission to do that.",
  not_found: "We couldn't find what you were looking for.",
  conflict: 'That conflicts with something that already exists.',
  rate_limited: 'Too many requests. Please wait a moment and try again.',
  network: "We couldn't reach the bakehouse. Check your connection and try again.",
  server: 'Something went wrong on our side. Please try again.',
  unknown: 'Something went wrong. Please try again.',
}

function kindFromStatus(status: number): AppErrorKind {
  if (status === 401) return 'unauthorized'
  if (status === 403) return 'forbidden'
  if (status === 404) return 'not_found'
  if (status === 409) return 'conflict'
  if (status === 429) return 'rate_limited'
  if (status >= 500) return 'server'
  return 'unknown'
}

/** Normalises anything thrown by the SDK into an `AppError`. */
export function toAppError(error: unknown): AppError {
  if (error instanceof AppwriteConfigError) {
    return { kind: 'unconfigured', message: MESSAGES.unconfigured, cause: error }
  }

  if (error instanceof AppwriteException) {
    const kind = kindFromStatus(error.code)
    return { kind, message: MESSAGES[kind], cause: error }
  }

  if (error instanceof TypeError && /fetch|network/i.test(error.message)) {
    return { kind: 'network', message: MESSAGES.network, cause: error }
  }

  return { kind: 'unknown', message: MESSAGES.unknown, cause: error }
}

/** True when the failure is "no such row", which is often not an error at all. */
export function isNotFound(error: unknown): boolean {
  return toAppError(error).kind === 'not_found'
}
