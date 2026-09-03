import type { ReactNode } from 'react'

import { Badge } from './Badge'
import type { BadgeSize, BadgeTone } from './Badge'

import './status-badge.css'

/**
 * What a status *means*, not what colour it is.
 *
 * Call sites choose from these rather than from `BadgeTone`, which is the whole
 * point: the moment a screen picks `tone="gold"` directly, the same state ends
 * up gold on one page and blue on another, and nobody notices until a customer
 * does. Re-theming later is then a change to one table instead of a search
 * through every admin screen.
 *
 * `progress` and `warning` currently resolve to the same gold. That is not an
 * oversight — they mean different things ("this is under way" versus "this
 * needs attention"), and keeping the names apart is what makes it possible to
 * give them different colours later without revisiting the call sites.
 */
export type StatusIntent =
  | 'neutral'
  | 'info'
  | 'progress'
  | 'success'
  | 'done'
  | 'warning'
  | 'critical'

const INTENT_TONES: Record<StatusIntent, BadgeTone> = {
  neutral: 'neutral',
  info: 'blue',
  progress: 'gold',
  success: 'green',
  done: 'chocolate',
  warning: 'gold',
  critical: 'danger',
}

interface StatusBadgeProps {
  /** The label. Always write real words — never rely on the colour alone. */
  children: ReactNode
  intent?: StatusIntent
  size?: BadgeSize
  /** Hides the dot. Use in a paragraph, where a marker reads as a bullet. */
  dot?: boolean
  className?: string
}

/**
 * The state of a record — an order in the queue, a product's availability, a
 * stock level.
 *
 * ## Not a replacement for `Badge`
 *
 * `Badge` labels an attribute that does not change: "Best Seller", "Eggless".
 * `StatusBadge` shows a value that moves through a lifecycle, which is why it
 * takes an intent rather than a colour and why it carries a dot: in a table of
 * forty rows the eye scans the markers, not the words.
 *
 * ## Colour is never the only signal
 *
 * The dot is a shape as well as a colour, the label is always real words, and
 * the tones are drawn from the brand palette, where green and gold differ in
 * lightness as well as hue. Somebody who cannot distinguish them still reads
 * "Ready" and "Being baked".
 *
 * The storefront's `OrderStatusBadge` stays separate on purpose: it speaks to
 * customers ("Being baked"), while the admin queue speaks to the kitchen
 * ("Preparing"). Two audiences, two vocabularies — the same word in both places
 * would be wrong for one of them.
 */
export function StatusBadge({
  children,
  intent = 'neutral',
  size = 'md',
  dot = true,
  className,
}: StatusBadgeProps) {
  return (
    <Badge
      tone={INTENT_TONES[intent]}
      size={size}
      variant="soft"
      className={['status-badge', `status-badge--${intent}`, className].filter(Boolean).join(' ')}
      {...(dot ? { icon: <span className="status-badge__dot" /> } : {})}
    >
      {children}
    </Badge>
  )
}
