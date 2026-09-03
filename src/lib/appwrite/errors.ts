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

/* -------------------------------------------------------------------------- */
/*  Friendly messages                                                         */
/* -------------------------------------------------------------------------- */

/**
 * Appwrite error *types* mapped to something a customer can act on.
 *
 * The `type` string is the useful discriminator, not the HTTP status: signing
 * in with the wrong password and signing in to an account that does not exist
 * are both 401, and the raw message ("Invalid credentials. Please check the
 * email and password.") is closer to acceptable than most, but several others
 * are not — `user_target_already_exists` means nothing to anyone.
 *
 * Deliberately, a wrong password and an unknown email give the **same** answer.
 * Distinguishing them turns the login form into a way to discover which email
 * addresses have accounts here.
 *
 * See https://appwrite.io/docs/advanced/platform/response-codes
 */
const AUTH_MESSAGES: Record<string, string> = {
  user_already_exists: 'An account with that email already exists. Try signing in instead.',
  user_email_already_exists:
    'An account with that email already exists. Try signing in instead.',
  user_invalid_credentials: 'That email and password combination did not work.',
  user_not_found: 'That email and password combination did not work.',
  user_blocked: 'This account has been suspended. Please get in touch and we will help.',
  user_password_mismatch: 'Those passwords do not match.',
  password_recently_used:
    'That password has been used on this account before. Please choose a different one.',
  password_personal_data:
    'That password contains personal details, which makes it easy to guess. Please choose another.',
  user_password_reset_required: 'Please reset your password before signing in.',
  user_session_already_exists: "You're already signed in.",
  user_unauthorized: 'Please sign in to continue.',
  general_argument_invalid: 'Please check the details above and try again.',
  general_rate_limit_exceeded:
    'Too many attempts. Please wait a minute or two and try again.',
  user_invalid_token: 'That link has expired or has already been used. Please request a new one.',
  general_unauthorized_scope: 'Please sign in to continue.',
}

/**
 * The message to show a customer for a failed request.
 *
 * Falls back through the type map, then the kind map, then a generic line — so
 * an Appwrite error type we have never seen still produces a sentence rather
 * than a raw API string or a blank space.
 */
export function toFriendlyMessage(error: unknown): string {
  if (error instanceof AppwriteException) {
    const byType = AUTH_MESSAGES[error.type]
    if (byType !== undefined) return byType
  }

  return toAppError(error).message
}
