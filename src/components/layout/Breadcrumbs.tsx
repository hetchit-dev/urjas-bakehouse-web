import { Fragment } from 'react'
import { Link } from 'react-router-dom'

import './breadcrumbs.css'

export interface Crumb {
  label: string
  /** Omitted on the last crumb, which is the current page. */
  to?: string
}

interface BreadcrumbsProps {
  items: readonly Crumb[]
  className?: string
}

/**
 * The trail back up the hierarchy.
 *
 * An ordered list inside a labelled `nav`, which is what lets a screen reader
 * announce "Breadcrumb navigation, list of 3 items" and skip it. The current
 * page is included but not a link, and carries `aria-current="page"` — a link
 * to the page you are already on is a small trap.
 *
 * The separators are generated content in CSS rather than characters in the
 * markup, so they are never read aloud.
 */
export function Breadcrumbs({ items, className }: BreadcrumbsProps) {
  if (items.length === 0) return null

  return (
    <nav aria-label="Breadcrumb" className={['breadcrumbs', className].filter(Boolean).join(' ')}>
      <ol className="breadcrumbs__list">
        {items.map((item, index) => (
          <Fragment key={`${item.label}-${String(index)}`}>
            <li className="breadcrumbs__item">
              {item.to !== undefined && index < items.length - 1 ? (
                <Link to={item.to} className="breadcrumbs__link">
                  {item.label}
                </Link>
              ) : (
                <span className="breadcrumbs__current" aria-current="page">
                  {item.label}
                </span>
              )}
            </li>
          </Fragment>
        ))}
      </ol>
    </nav>
  )
}
