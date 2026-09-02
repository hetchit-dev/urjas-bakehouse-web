import { Link } from 'react-router-dom'

import { Container } from '@/components/layout/Container'
import { Button } from '@/components/ui/Button'
import { buttonClassName } from '@/components/ui/buttonStyles'
import { env } from '@/lib/env'

import './state.css'

interface ErrorStateProps {
  error?: unknown
  title?: string
  description?: string
  /** When provided, renders a retry button. */
  onRetry?: () => void
  /** Shows a link back to the homepage. */
  showHomeLink?: boolean
  /** Skips the Container wrapper when already inside one. */
  bare?: boolean
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

function getErrorMessage(error: unknown): string | null {
  if (error instanceof Error) return error.message
  if (typeof error === 'string') return error
  return null
}

/**
 * The shared failure state, used by the React error boundary and the router's
 * error element.
 *
 * `role="alert"` announces the failure as soon as it renders. The underlying
 * message is shown in development only: in production it risks leaking internal
 * detail and means nothing to a customer.
 */
export function ErrorState({
  error,
  title = 'Something went wrong',
  description = "Sorry about that — the page didn't load properly. Please try again. If it keeps happening, get in touch and we'll help.",
  onRetry,
  showHomeLink = true,
  bare = false,
  size = 'lg',
  className,
}: ErrorStateProps) {
  const message = env.isDev ? getErrorMessage(error) : null

  const content = (
    <div className={['state', `state--${size}`, className].filter(Boolean).join(' ')} role="alert">
      <div className="state__icon" aria-hidden="true">
        ✻
      </div>

      <h1 className="state__title">{title}</h1>
      <p className="state__description">{description}</p>

      {message ? (
        <pre className="state__detail">
          <code>{message}</code>
        </pre>
      ) : null}

      <div className="state__actions">
        {onRetry ? (
          <Button variant="primary" onClick={onRetry}>
            Try again
          </Button>
        ) : null}
        {showHomeLink ? (
          <Link to="/" className={buttonClassName({ variant: 'ghost' })}>
            Back to home
          </Link>
        ) : null}
      </div>
    </div>
  )

  if (bare) return content

  return <Container width="narrow">{content}</Container>
}
