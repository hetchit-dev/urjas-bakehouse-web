import type { ReactNode } from 'react'
import { useId } from 'react'

import { Container } from './Container'

import './section.css'

type SectionTone = 'default' | 'surface' | 'muted'
type SectionSpacing = 'sm' | 'md' | 'lg'

interface SectionProps {
  children: ReactNode
  /** Rendered as the section heading and used to label the region for screen readers. */
  title?: string
  /** Supporting line shown under the title. */
  description?: string
  /** Optional element aligned opposite the title, e.g. a "View all" link. */
  action?: ReactNode
  tone?: SectionTone
  spacing?: SectionSpacing
  containerWidth?: 'default' | 'narrow' | 'full'
  className?: string
}

/**
 * A vertical page band: background tone, consistent vertical rhythm, an
 * optional heading block, and a Container around the content.
 */
export function Section({
  children,
  title,
  description,
  action,
  tone = 'default',
  spacing = 'md',
  containerWidth = 'default',
  className,
}: SectionProps) {
  const headingId = useId()
  const classes = ['section', `section--${tone}`, `section--${spacing}`, className]
    .filter(Boolean)
    .join(' ')

  return (
    <section className={classes} aria-labelledby={title ? headingId : undefined}>
      <Container width={containerWidth}>
        {title ? (
          <div className="section__header">
            <div className="section__heading-group">
              <h2 id={headingId} className="section__title">
                {title}
              </h2>
              {description ? <p className="section__description">{description}</p> : null}
            </div>
            {action ? <div className="section__action">{action}</div> : null}
          </div>
        ) : null}
        {children}
      </Container>
    </section>
  )
}
