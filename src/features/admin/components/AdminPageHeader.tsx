import type { ReactNode } from 'react'

import './admin-page-header.css'

interface AdminPageHeaderProps {
  title: string
  description?: string
  /** Page-level actions, aligned opposite the title on wide screens. */
  actions?: ReactNode
}

/**
 * The heading block every admin screen opens with.
 *
 * Shared so all seven sections use the same `h1` level, size and spacing.
 * Somebody working through the panel moves between these screens dozens of
 * times an hour, and headings that shift by a few pixels between them make the
 * whole tool feel unfinished.
 *
 * The `actions` slot is where "New product" and friends will go. It is empty
 * today because nothing writes yet.
 */
export function AdminPageHeader({ title, description, actions }: AdminPageHeaderProps) {
  return (
    <header className="admin-page-header">
      <div className="admin-page-header__text">
        <h1 className="admin-page-header__title">{title}</h1>
        {description ? <p className="admin-page-header__description">{description}</p> : null}
      </div>
      {actions ? <div className="admin-page-header__actions">{actions}</div> : null}
    </header>
  )
}
