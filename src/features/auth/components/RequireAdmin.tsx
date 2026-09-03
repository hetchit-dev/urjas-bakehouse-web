import type { ReactNode } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'

import { ErrorState } from '@/components/feedback/ErrorState'
import { LoadingFallback } from '@/components/feedback/LoadingBoundary'
import { AdminUnauthorized } from '@/features/admin/components/AdminUnauthorized'
import { useAdminAccess } from '../hooks/useAdminAccess'
import { useAuth } from '../hooks/useAuth'

interface RequireAdminProps {
  /** Where to send a signed-out visitor. */
  redirectTo?: string
  /** Guarded content. Omit to guard a nested route's `<Outlet />`. */
  children?: ReactNode
}

/**
 * Gates a route on verified membership of the admins team.
 *
 * ## What this is, and what it is not
 *
 * This is a **user-experience** guard. It keeps customers out of screens that
 * would be useless to them and keeps staff from clicking buttons that would
 * fail. It is not what stops an attacker, and it must never be described as
 * though it were: every check it makes happens in a browser the visitor
 * controls, so it can be bypassed by anyone willing to open devtools.
 *
 * What stops them is on the other side of the network. Every table and the
 * media bucket grant create, update and delete to `Role.team('admins')` only,
 * and Appwrite evaluates that server-side on each request. Someone who forces
 * their way past this component reaches an admin panel in which nothing works:
 * no product saves, no order updates, no uploads. See
 * docs/APPWRITE_SETUP.md §6 and §9.
 *
 * That is the property worth protecting when this file changes — the panel must
 * stay useless without a real membership, so that this guard never becomes
 * load-bearing.
 *
 * ## Order of the states
 *
 * Signed-out is settled before authorisation is even asked about, because
 * "sign in" is a better answer than "you are not an admin" for somebody with no
 * session at all — and it lets an admin land on the right page after signing
 * in.
 *
 * A failed check **denies**. If the membership request could not be completed,
 * the honest answer is that we do not know, and "we do not know" must never
 * open the door. It renders as a retryable error rather than as the denial
 * screen, so a real admin on a flaky connection is not told they lack access
 * they actually have.
 */
export function RequireAdmin({ redirectTo = '/login', children }: RequireAdminProps) {
  const { status } = useAuth()
  const admin = useAdminAccess()
  const location = useLocation()

  if (status === 'loading') {
    return <LoadingFallback label="Checking your session" />
  }

  if (status === 'unauthenticated') {
    return <Navigate to={redirectTo} state={{ from: location }} replace />
  }

  if (admin.isPending) {
    return <LoadingFallback label="Checking your access" />
  }

  if (admin.isError) {
    return (
      <ErrorState
        error={admin.error}
        title="We couldn't confirm your access"
        description="Your admin access couldn't be checked just now, so this page stayed shut. That is usually a connection problem rather than a permissions one — try again in a moment."
        onRetry={admin.refetch}
      />
    )
  }

  if (!admin.isAdmin) {
    return <AdminUnauthorized />
  }

  return <>{children ?? <Outlet />}</>
}
