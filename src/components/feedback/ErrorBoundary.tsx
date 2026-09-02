import { Component } from 'react'
import type { ErrorInfo, ReactNode } from 'react'

import { ErrorState } from './ErrorState'

interface ErrorBoundaryProps {
  children: ReactNode
  /** Replaces the default error UI. Receives the caught error and a reset callback. */
  fallback?: (error: Error, reset: () => void) => ReactNode
}

interface ErrorBoundaryState {
  error: Error | null
}

/**
 * Top-level error boundary. React only surfaces render-phase errors to class
 * components, so this stays a class.
 *
 * The router has its own `errorElement` for navigation and loader failures;
 * this catches everything outside the router, including a failure to render the
 * router itself.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error }
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    // Replaced by a real reporter (e.g. Sentry) at the monitoring phase.
    console.error('Unhandled error:', error, info.componentStack)
  }

  private readonly reset = () => {
    this.setState({ error: null })
  }

  override render() {
    const { error } = this.state
    const { children, fallback } = this.props

    if (error) {
      return fallback?.(error, this.reset) ?? <ErrorState error={error} onRetry={this.reset} />
    }

    return children
  }
}
