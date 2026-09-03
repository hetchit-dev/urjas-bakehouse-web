import type { ReactNode } from 'react'

import './account.css'

interface AccountPageHeaderProps {
  title: string
  description?: string
  /** Aligned opposite the title on wide screens. */
  action?: ReactNode
}

/**
 * The heading block each account screen opens with.
 *
 * Shared so every page in the section uses the same `h1` level, size and
 * spacing — the account area is the one place a customer moves between four
 * pages in a row, and inconsistent headings there read as four different sites.
 */
export function AccountPageHeader({ title, description, action }: AccountPageHeaderProps) {
  return (
    <header className="account-header">
      <div className="account-header__text">
        <h1 className="account-header__title">{title}</h1>
        {description ? <p className="account-header__description">{description}</p> : null}
      </div>
      {action ? <div className="account-header__action">{action}</div> : null}
    </header>
  )
}
