import type { ReactNode } from 'react'
import { useLocation } from 'react-router-dom'

import { Section } from '@/components/layout/Section'

interface RoutePlaceholderProps {
  /** The screen this route will become, e.g. "Product detail". */
  title: string
  /** What the finished page will contain. */
  note?: string
  /** Route params or other detail worth showing while developing. */
  children?: ReactNode
}

/**
 * Development-only stand-in for a route that has not been built yet.
 *
 * Every one of these is expected to be deleted — a route still rendering a
 * placeholder is a route that is not done.
 */
export function RoutePlaceholder({ title, note, children }: RoutePlaceholderProps) {
  const { pathname } = useLocation()

  return (
    <Section spacing="lg">
      <div className="route-placeholder">
        <p className="route-placeholder__eyebrow">Placeholder</p>
        <h1>{title}</h1>
        <p className="route-placeholder__path">{pathname}</p>
        {note ? <p className="route-placeholder__note">{note}</p> : null}
        {children}
      </div>
    </Section>
  )
}
