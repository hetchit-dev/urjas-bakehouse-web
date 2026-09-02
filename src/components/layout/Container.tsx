import type { ElementType, ReactNode } from 'react'

import './container.css'

type ContainerWidth = 'narrow' | 'default' | 'wide' | 'full'

interface ContainerProps {
  children: ReactNode
  /**
   * `narrow` suits long-form text, `wide` suits dense admin tables, `full`
   * removes the max-width but keeps the page gutters.
   */
  width?: ContainerWidth
  /** Render as a different element when the wrapper carries semantic meaning. */
  as?: ElementType
  className?: string
}

/**
 * Horizontal page gutter and max-width. Every full-width band should place its
 * content inside a Container rather than setting its own padding.
 */
export function Container({
  children,
  width = 'default',
  as: Element = 'div',
  className,
}: ContainerProps) {
  const classes = ['container', `container--${width}`, className].filter(Boolean).join(' ')

  return <Element className={classes}>{children}</Element>
}
