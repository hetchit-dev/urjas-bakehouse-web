import { isRouteErrorResponse, useRouteError } from 'react-router-dom'

import { ErrorState } from './ErrorState'
import { NotFound } from './NotFound'

/**
 * The router's `errorElement`. Catches errors thrown during navigation,
 * rendering, and (later) loaders and actions.
 *
 * A 404 response is not an error to apologise for, so it renders the dedicated
 * not-found page instead of the generic failure state.
 */
export function RouteErrorBoundary() {
  const error = useRouteError()

  if (isRouteErrorResponse(error)) {
    if (error.status === 404) {
      return <NotFound />
    }

    return (
      <ErrorState
        error={error}
        title={`${error.status} — ${error.statusText}`}
        description="That request couldn't be completed. Please try again in a moment."
      />
    )
  }

  return <ErrorState error={error} />
}
