import type { ElementType, ReactNode } from 'react'

import './container.css'

type ContainerWidth = 'default' | 'narrow' | 'full'

interface ContainerProps {
  children: ReactNode
  /** `narrow` suits long-form text; `full` removes the max-width but keeps gutters. */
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
