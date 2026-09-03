import type { ReactNode } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'

import { LoadingFallback } from '@/components/feedback/LoadingBoundary'
import { useAuth } from '../hooks/useAuth'

interface RequireAuthProps {
  /** Where to send a signed-out visitor. */
  redirectTo?: string
  /** Guarded content. Omit to guard a nested route's `<Outlet />`. */
  children?: ReactNode
}

/**
 * Gates a route on being signed in.
 *
 * ## Waiting matters
 *
 * The session is restored by an asynchronous call, so on a hard refresh of
 * `/account` the first render genuinely does not know yet. Redirecting during
 * that moment would bounce every signed-in customer to the login page on every
 * refresh, then bounce them back — visible, and it loses their place. So
 * `loading` renders the loading state and decides nothing.
 *
 * ## Coming back to where you were
 *
 * The attempted location is passed to the login page in router state, so
 * signing in returns the customer to the page they asked for instead of
 * dumping them on a dashboard. `replace` keeps the guarded URL out of history,
 * so "back" from the login page does not land on a redirect loop.
 *
 * ## Not authorisation
 *
 * This answers "is anyone signed in", nothing more. Admin access is a different
 * question — team membership, enforced by Appwrite's own permissions rather
 * than by a component — and is deliberately not handled here.
 */
export function RequireAuth({ redirectTo = '/login', children }: RequireAuthProps) {
  const { status } = useAuth()
  const location = useLocation()

  if (status === 'loading') {
    return <LoadingFallback label="Checking your session" />
  }

  if (status === 'unauthenticated') {
    return <Navigate to={redirectTo} state={{ from: location }} replace />
  }

  return <>{children ?? <Outlet />}</>
}
