import { Link } from 'react-router-dom'

import { Container } from '@/components/layout/Container'
import { env } from '@/lib/env'

import './error-state.css'

interface ErrorStateProps {
  error?: unknown
  title?: string
  description?: string
  /** When provided, renders a retry button. */
  onRetry?: () => void
  /** Shows a link back to the homepage. */
  showHomeLink?: boolean
}

function getErrorMessage(error: unknown): string | null {
  if (error instanceof Error) return error.message
  if (typeof error === 'string') return error
  return null
}

/**
 * The shared error presentation, used by both the React error boundary and the
 * router's error element.
 *
 * The underlying error message is shown in development only — in production it
 * could leak internal detail, and it means nothing to a customer.
 */
export function ErrorState({
  error,
  title = 'Something went wrong',
  description = "Sorry about that. The page didn't load properly. Please try again — if it keeps happening, get in touch and we'll help.",
  onRetry,
  showHomeLink = true,
}: ErrorStateProps) {
  const message = env.isDev ? getErrorMessage(error) : null

  return (
    <Container width="narrow">
      <div className="error-state" role="alert">
        <p className="error-state__mark" aria-hidden="true">
          ✻
        </p>
        <h1 className="error-state__title">{title}</h1>
        <p className="error-state__description">{description}</p>

        {message ? (
          <pre className="error-state__detail">
            <code>{message}</code>
          </pre>
        ) : null}

        <div className="error-state__actions">
          {onRetry ? (
            <button type="button" className="error-state__button" onClick={onRetry}>
              Try again
            </button>
          ) : null}
          {showHomeLink ? (
            <Link to="/" className="error-state__link">
              Back to home
            </Link>
          ) : null}
        </div>
      </div>
    </Container>
  )
}
