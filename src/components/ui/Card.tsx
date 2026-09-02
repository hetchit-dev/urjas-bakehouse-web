import type { ElementType, ReactNode } from 'react'

import './card.css'

export type CardTone = 'surface' | 'cream' | 'muted' | 'outline'
export type CardPadding = 'none' | 'sm' | 'md' | 'lg'

interface CardProps {
  children: ReactNode
  tone?: CardTone
  padding?: CardPadding
  /** Adds a hover lift. Only use when the whole card is a link or button. */
  interactive?: boolean
  elevation?: 'none' | 'sm' | 'md' | 'lg'
  /** Use `article`, `li` or `section` where the surrounding markup calls for it. */
  as?: ElementType
  className?: string
}

/**
 * A rounded surface panel — the base for product cards, summary panels, admin
 * tables and form groups.
 *
 * Card renders a plain container by default. `interactive` only changes how it
 * looks; a clickable card must still contain a real link or button so it is
 * reachable by keyboard.
 */
export function Card({
  children,
  tone = 'surface',
  padding = 'md',
  interactive = false,
  elevation = 'sm',
  as: Element = 'div',
  className,
}: CardProps) {
  const classes = [
    'card',
    `card--${tone}`,
    `card--pad-${padding}`,
    `card--elev-${elevation}`,
    interactive ? 'card--interactive' : null,
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return <Element className={classes}>{children}</Element>
}

interface CardSlotProps {
  children: ReactNode
  className?: string
}

/** Optional header row inside a Card. */
export function CardHeader({ children, className }: CardSlotProps) {
  return <div className={['card__header', className].filter(Boolean).join(' ')}>{children}</div>
}

/** Optional footer row inside a Card, separated by a hairline rule. */
export function CardFooter({ children, className }: CardSlotProps) {
  return <div className={['card__footer', className].filter(Boolean).join(' ')}>{children}</div>
}
