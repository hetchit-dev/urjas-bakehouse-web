import { useQuery } from '@tanstack/react-query'

import { checkAdminAccess } from '../api/adminRepository'
import type { AdminAccess } from '../api/adminRepository'
import { authKeys } from '../authContext'
import { useAuth } from './useAuth'

export interface AdminAccessResult extends AdminAccess {
  /** The check has not answered yet. Treat as "not an admin" when rendering. */
  isPending: boolean
  /** The check could not be completed. Never treat this as permission. */
  isError: boolean
  error: Error | null
  refetch: () => void
}

/**
 * Verified administrator status for the signed-in user.
 *
 * ## Three states, not two
 *
 * "Not an admin", "we don't know yet" and "we couldn't find out" are different
 * answers, and collapsing them into a boolean is how guards get written that
 * grant access during a network failure. Callers that only want to *show*
 * something — the Admin link in the header — render it on `isAdmin` alone, so
 * pending and failed both come out as hidden. `RequireAdmin` distinguishes all
 * three, because a customer who is genuinely denied and an admin whose check
 * timed out need to be told different things.
 *
 * ## Cost
 *
 * The query runs for signed-in visitors only; a signed-out one never issues it.
 * For a signed-in customer it is a single small request that returns an empty
 * team list, cached for five minutes and shared by every component that asks.
 *
 * Losing admin rights therefore takes up to five minutes to disappear from the
 * navigation. That is a cosmetic delay only: the moment the membership is
 * removed, Appwrite rejects the writes, whatever the nav still shows.
 */
export function useAdminAccess(): AdminAccessResult {
  const { user } = useAuth()
  const userId = user?.id ?? ''

  const query = useQuery({
    queryKey: authKeys.admin(userId),
    queryFn: () => checkAdminAccess(userId),
    enabled: userId.length > 0,
    staleTime: 5 * 60 * 1000,
  })

  return {
    isAdmin: query.data?.isAdmin ?? false,
    roles: query.data?.roles ?? [],
    // A disabled query sits in `pending` forever. For a signed-out visitor the
    // answer is settled — nobody is an admin — so it must not read as pending,
    // or every guard would wait for a request that is never sent.
    isPending: userId.length > 0 && query.isPending,
    isError: query.isError,
    error: query.error,
    refetch: () => {
      void query.refetch()
    },
  }
}
