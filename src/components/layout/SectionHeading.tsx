import type { ReactNode } from 'react'

import './section-heading.css'

interface SectionHeadingProps {
  title: ReactNode
  /** Small label above the title, e.g. "Freshly baked". */
  eyebrow?: ReactNode
  description?: ReactNode
  /** Aligned opposite the title on wide screens, e.g. a "View all" link. */
  action?: ReactNode
  /**
   * Heading level. Pick the one that fits the document outline — never skip a
   * level to get a particular size; use `size` for that.
   */
  as?: 'h1' | 'h2' | 'h3' | 'h4'
  size?: 'sm' | 'md' | 'lg'
  align?: 'start' | 'center'
  /** Passed through so a section can be labelled by this heading. */
  id?: string
  className?: string
}

/**
 * The heading block that opens a page section: optional eyebrow, a heading,
 * an optional description, and an optional action aligned opposite.
 */
export function SectionHeading({
  title,
  eyebrow,
  description,
  action,
  as: Heading = 'h2',
  size = 'md',
  align = 'start',
  id,
  className,
}: SectionHeadingProps) {
  const classes = [
    'section-heading',
    `section-heading--${size}`,
    `section-heading--${align}`,
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={classes}>
      <div className="section-heading__text">
        {eyebrow ? <p className="section-heading__eyebrow">{eyebrow}</p> : null}
        <Heading id={id} className="section-heading__title">
          {title}
        </Heading>
        {description ? <p className="section-heading__description">{description}</p> : null}
      </div>

      {action ? <div className="section-heading__action">{action}</div> : null}
    </div>
  )
}
