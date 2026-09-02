import { RouterProvider } from 'react-router-dom'

import { router } from '@/app/router'
import { ErrorBoundary } from '@/components/feedback/ErrorBoundary'

/**
 * Application root.
 *
 * The ErrorBoundary sits outside the router so it still catches a failure to
 * mount the router itself; the router's own `errorElement` handles everything
 * that happens during navigation.
 */
export function App() {
  return (
    <ErrorBoundary>
      <RouterProvider router={router} />
    </ErrorBoundary>
  )
}
