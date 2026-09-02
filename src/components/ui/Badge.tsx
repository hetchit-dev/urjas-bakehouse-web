import type { ReactNode } from 'react'

import './badge.css'

export type BadgeTone =
  | 'neutral'
  | 'pink'
  | 'gold'
  | 'green'
  | 'blue'
  | 'chocolate'
  | 'danger'

export type BadgeSize = 'sm' | 'md'

interface BadgeProps {
  children: ReactNode
  tone?: BadgeTone
  size?: BadgeSize
  /** Softer fill with a matching border. Use on busy surfaces like product cards. */
  variant?: 'solid' | 'soft'
  /** Decorative mark shown before the label, hidden from assistive technology. */
  icon?: ReactNode
  className?: string
}

/**
 * A small status or attribute label — "Best Seller", "Eggless", "Pickup Only".
 *
 * A badge is presentational. When its meaning is not already in the surrounding
 * text (an order status, say), give the container an accessible name rather
 * than relying on the badge alone.
 */
export function Badge({
  children,
  tone = 'neutral',
  size = 'md',
  variant = 'soft',
  icon,
  className,
}: BadgeProps) {
  const classes = ['badge', `badge--${tone}`, `badge--${variant}`, `badge--${size}`, className]
    .filter(Boolean)
    .join(' ')

  return (
    <span className={classes}>
      {icon ? (
        <span className="badge__icon" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      {children}
    </span>
  )
}
