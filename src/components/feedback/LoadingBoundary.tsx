import type { ReactNode } from 'react'
import { Suspense } from 'react'

import './loading-boundary.css'

interface LoadingFallbackProps {
  /** Announced to assistive technology while the content loads. */
  label?: string
}

/**
 * The shared loading state. Kept deliberately plain — branded skeletons replace
 * it per surface once the real pages exist.
 */
export function LoadingFallback({ label = 'Loading' }: LoadingFallbackProps) {
  return (
    <div className="loading-fallback" role="status" aria-live="polite">
      <span className="loading-fallback__dot" />
      <span className="loading-fallback__dot" />
      <span className="loading-fallback__dot" />
      <span className="loading-fallback__label">{label}…</span>
    </div>
  )
}

interface LoadingBoundaryProps {
  children: ReactNode
  label?: string
  fallback?: ReactNode
}

/**
 * Suspense boundary used around lazily loaded routes and, later, around
 * data-fetching subtrees.
 */
export function LoadingBoundary({ children, label = 'Loading', fallback }: LoadingBoundaryProps) {
  return <Suspense fallback={fallback ?? <LoadingFallback label={label} />}>{children}</Suspense>
}
