import { QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from 'react-router-dom'

import { router } from '@/app/router'
import { ErrorBoundary } from '@/components/feedback/ErrorBoundary'
import { AuthProvider } from '@/features/auth/AuthProvider'
import { queryClient } from '@/lib/query/queryClient'

/**
 * Application root.
 *
 * The ErrorBoundary sits outside the router so it still catches a failure to
 * mount the router itself; the router's own `errorElement` handles everything
 * that happens during navigation.
 *
 * QueryClientProvider wraps the router so a cache entry survives navigation —
 * that is what stops /shop and /shop/:category from each fetching the
 * catalogue. AuthProvider sits inside it, because the session is itself a
 * query, and outside the router, so the session is restored once for the whole
 * app rather than per route.
 */
export function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <RouterProvider router={router} />
        </AuthProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  )
}
