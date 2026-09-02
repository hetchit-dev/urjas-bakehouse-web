import type { ReactNode } from 'react'
import { useId } from 'react'

import { Container } from './Container'
import { SectionHeading } from './SectionHeading'

import './section.css'

type SectionTone = 'default' | 'surface' | 'muted' | 'soft'
type SectionSpacing = 'none' | 'sm' | 'md' | 'lg'

interface SectionProps {
  children: ReactNode
  /** Rendered as the section heading and used to label the region. */
  title?: string
  eyebrow?: ReactNode
  description?: ReactNode
  /** Optional element aligned opposite the title, e.g. a "View all" link. */
  action?: ReactNode
  headingAlign?: 'start' | 'center'
  headingSize?: 'sm' | 'md' | 'lg'
  tone?: SectionTone
  spacing?: SectionSpacing
  containerWidth?: 'default' | 'narrow' | 'wide' | 'full'
  className?: string
}

/**
 * A vertical page band: background tone, consistent vertical rhythm, an
 * optional SectionHeading, and a Container around the content.
 *
 * When a title is given the band is labelled by it, so screen reader users can
 * navigate between regions by name.
 */
export function Section({
  children,
  title,
  eyebrow,
  description,
  action,
  headingAlign = 'start',
  headingSize = 'md',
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
          <SectionHeading
            id={headingId}
            title={title}
            size={headingSize}
            align={headingAlign}
            {...(eyebrow !== undefined ? { eyebrow } : {})}
            {...(description !== undefined ? { description } : {})}
            {...(action !== undefined ? { action } : {})}
          />
        ) : null}

        {children}
      </Container>
    </section>
  )
}
