import { AVAILABILITY_LABELS } from '../types'
import type { Availability } from '../types'

import './availability-indicator.css'

interface AvailabilityIndicatorProps {
  availability: Availability
  size?: 'sm' | 'md'
  /**
   * Adds the remaining count to the label, e.g. "Only 3 left". Pass it only
   * where the number is genuinely known and tracked — an invented figure is
   * worse than none.
   */
  stock?: number | undefined
  className?: string
}

/**
 * The single place a product's availability is rendered.
 *
 * Extracted so a card, a grid and a detail page cannot drift into three
 * different vocabularies for the same three states.
 *
 * Colour is never the only signal: each state has its own wording, so the
 * meaning survives greyscale, colour blindness and a screen reader. The dot is
 * decorative and hidden from assistive technology.
 */
export function AvailabilityIndicator({
  availability,
  size = 'md',
  stock,
  className,
}: AvailabilityIndicatorProps) {
  const label =
    availability === 'low_stock' && stock !== undefined && stock > 0
      ? `Only ${String(stock)} left`
      : AVAILABILITY_LABELS[availability]

  const classes = [
    'availability',
    `availability--${availability}`,
    `availability--${size}`,
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <p className={classes}>
      <span className="availability__dot" aria-hidden="true" />
      {label}
    </p>
  )
}
