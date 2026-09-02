import type { ReactNode } from 'react'

import './state.css'

interface EmptyStateProps {
  title: string
  description?: string
  /** Decorative mark above the title. Hidden from assistive technology. */
  icon?: ReactNode
  /** Primary action, e.g. a "Browse the shop" button or link. */
  action?: ReactNode
  /** Secondary action shown beside the primary one. */
  secondaryAction?: ReactNode
  size?: 'sm' | 'md' | 'lg'
  /** Wraps the content in a dashed panel. Useful inside a card or table. */
  bordered?: boolean
  className?: string
}

/**
 * Shown where content would be but there is none yet — an empty cart, no
 * orders, a filter that matched nothing.
 *
 * An empty state is normal, not an error, so it uses no alert role. The heading
 * is an `h2`: these appear inside a page that already has an `h1`.
 */
export function EmptyState({
  title,
  description,
  icon,
  action,
  secondaryAction,
  size = 'md',
  bordered = false,
  className,
}: EmptyStateProps) {
  const classes = [
    'state',
    `state--${size}`,
    bordered ? 'state--bordered' : null,
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={classes}>
      {icon ? (
        <div className="state__icon" aria-hidden="true">
          {icon}
        </div>
      ) : null}

      <h2 className="state__title">{title}</h2>
      {description ? <p className="state__description">{description}</p> : null}

      {action || secondaryAction ? (
        <div className="state__actions">
          {action}
          {secondaryAction}
        </div>
      ) : null}
    </div>
  )
}
