import type { FormEvent, ReactNode } from 'react'

import { Container } from '@/components/layout/Container'

import './auth-card.css'

interface AuthCardProps {
  title: string
  description?: ReactNode
  children: ReactNode
  /** Links under the card, e.g. "Already have an account?". */
  footer?: ReactNode
  onSubmit?: (event: FormEvent<HTMLFormElement>) => void
  /** Shown above the fields, announced as soon as it appears. */
  error?: string | null
  /** Shown above the fields in a positive tone. */
  success?: string | null
}

/**
 * The shared shell for the four authentication forms.
 *
 * One component so sign-in, sign-up, forgot and reset cannot drift into four
 * slightly different layouts, and so the error and success regions behave
 * identically on all of them.
 *
 * The error is `role="alert"` — a failed sign-in must be announced without the
 * customer having to go looking for it. Both regions are always in the DOM and
 * collapse when empty, because a live region inserted with text already inside
 * it is unreliably announced.
 */
export function AuthCard({
  title,
  description,
  children,
  footer,
  onSubmit,
  error,
  success,
}: AuthCardProps) {
  return (
    <Container width="narrow" className="auth-card__wrap">
      <div className="auth-card">
        <h1 className="auth-card__title">{title}</h1>
        {description ? <p className="auth-card__description">{description}</p> : null}

        <p className="auth-card__error" role="alert">
          {error ?? ''}
        </p>
        <p className="auth-card__success" role="status">
          {success ?? ''}
        </p>

        <form className="auth-card__form" onSubmit={onSubmit} noValidate>
          {children}
        </form>
      </div>

      {footer ? <div className="auth-card__footer">{footer}</div> : null}
    </Container>
  )
}
