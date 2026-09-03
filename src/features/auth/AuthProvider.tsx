import { useCallback, useMemo } from 'react'
import type { ReactNode } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'

import * as authApi from './api/authRepository'
import type { SignupInput } from './api/authRepository'
import { AuthContext, authKeys } from './authContext'
import type { AuthContextValue } from './authContext'
import type { AuthUser as User } from './types'

/**
 * Session state for the whole application.
 *
 * ## Restoration
 *
 * Appwrite keeps the session in a cookie it manages, so "restoring" a session
 * is one call to `account.get()` on boot. That call is a TanStack Query rather
 * than an effect, which gives deduplication, a cache every component reads, and
 * one place to invalidate from — the same machinery the catalogue already uses.
 *
 * `retry: false`: a 401 here means "not signed in", which is a perfectly normal
 * answer and not something retrying will improve.
 *
 * ## The cart is deliberately untouched
 *
 * Signing in does not clear, merge or reload the cart. It lives in
 * localStorage under its own key with no user in it, so a cart built while
 * browsing anonymously is still there after signing in — which is the whole
 * point, since signing in is usually something someone does *because* they are
 * about to check out.
 *
 * Signing out leaves it alone too: the items are still what the person wants to
 * buy, and guest checkout is supported. The trade-off is a shared device, where
 * the next person sees the previous cart. For a pickup bakery that is the
 * better failure than silently discarding an order someone spent time building.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()

  const session = useQuery({
    queryKey: authKeys.session(),
    queryFn: async () => {
      const user = await authApi.getCurrentUser()
      // Heals an account whose profile row is missing, on the next visit
      // rather than leaving it broken until someone notices.
      if (user) void authApi.ensureProfile(user)
      return user
    },
    retry: false,
    staleTime: 5 * 60 * 1000,
  })

  const setSession = useCallback(
    (user: User | null) => {
      queryClient.setQueryData(authKeys.session(), user)
    },
    [queryClient],
  )

  const signup = useCallback(
    async (input: SignupInput) => {
      const user = await authApi.signup(input)
      setSession(user)
      return user
    },
    [setSession],
  )

  const login = useCallback(
    async (email: string, password: string) => {
      const user = await authApi.login(email, password)
      setSession(user)
      return user
    },
    [setSession],
  )

  const logout = useCallback(async () => {
    await authApi.logout()
    setSession(null)

    /*
     * Only the auth-scoped cache is dropped. `queryClient.clear()` would take
     * the catalogue with it, so the next page would re-fetch every product for
     * no reason — and it would not touch the cart, which is not in this cache
     * at all and is meant to survive.
     */
    await queryClient.invalidateQueries({ queryKey: authKeys.all })
  }, [queryClient, setSession])

  const refresh = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: authKeys.session() })
  }, [queryClient])

  const value = useMemo<AuthContextValue>(() => {
    const user = session.data ?? null

    return {
      user,
      status: session.isPending ? 'loading' : user ? 'authenticated' : 'unauthenticated',
      isLoading: session.isPending,
      isAuthenticated: user !== null,
      signup,
      login,
      logout,
      refresh,
    }
  }, [session.data, session.isPending, signup, login, logout, refresh])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
