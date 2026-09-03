import { QueryClient } from '@tanstack/react-query'

import { toAppError } from '@/lib/appwrite/errors'

/**
 * Failures that will never succeed on a retry.
 *
 * Retrying a 404 or a permission error just delays the error state by a few
 * seconds and burns requests against the plan's quota. Network and server
 * failures are the ones worth retrying.
 */
const TERMINAL_KINDS = new Set(['unconfigured', 'unauthorized', 'forbidden', 'not_found'])

/**
 * The application's single QueryClient.
 *
 * Created at module scope rather than inside a component so it survives
 * remounts — including StrictMode's double-invoked effects in development,
 * which would otherwise throw the cache away on every mount.
 *
 * Defaults are tuned for a catalogue site:
 *
 * - `staleTime: 5 minutes`. Products change when the bakehouse edits them, not
 *   second to second. Long staleness is what makes moving between /shop,
 *   /shop/:category and a product page instant instead of a fresh request each
 *   time.
 * - `refetchOnWindowFocus: false`. Re-fetching a menu because someone switched
 *   tabs is noise, not freshness.
 * - `retry` skips failures that cannot be fixed by trying again.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      gcTime: 30 * 60 * 1000,
      refetchOnWindowFocus: false,
      retry: (failureCount, error) => {
        if (TERMINAL_KINDS.has(toAppError(error).kind)) return false
        return failureCount < 2
      },
    },
  },
})
