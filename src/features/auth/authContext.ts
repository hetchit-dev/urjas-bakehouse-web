import { createContext } from 'react'

import type { AuthUser } from './types'
import type { SignupInput } from './api/authRepository'

/**
 * The auth context, its types and its query keys.
 *
 * Separate from `AuthProvider.tsx` because a module that exports both a
 * component and other values defeats React Fast Refresh — an edit to the
 * provider would remount the whole tree rather than hot-swapping it. The same
 * split as `buttonStyles.ts`.
 */

export const authKeys = {
  all: ['auth'] as const,
  session: () => [...authKeys.all, 'session'] as const,
  profile: (userId: string) => [...authKeys.all, 'profile', userId] as const,
  /**
   * Whether this user is an administrator. Keyed by user id so signing out and
   * in as somebody else can never serve the previous person's answer, and
   * nested under `auth` so signing out drops it with the rest of the session.
   */
  admin: (userId: string) => [...authKeys.all, 'admin', userId] as const,
}

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated'

export interface AuthContextValue {
  user: AuthUser | null
  status: AuthStatus
  /** True only while the very first session check is in flight. */
  isLoading: boolean
  isAuthenticated: boolean
  signup: (input: SignupInput) => Promise<AuthUser>
  login: (email: string, password: string) => Promise<AuthUser>
  logout: () => Promise<void>
  /** Re-reads the session, e.g. after a password change elsewhere. */
  refresh: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
