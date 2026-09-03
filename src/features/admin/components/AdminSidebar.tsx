import { SignOutIcon } from '@/components/icons'
import { Logo } from '@/components/layout/Logo'
import { useAuth } from '@/features/auth/hooks/useAuth'

import { useAdminSignOut } from '../hooks/useAdminSignOut'
import { AdminNav } from './AdminNav'

import './admin-sidebar.css'

/**
 * The desktop navigation rail.
 *
 * Hidden below the `lg` breakpoint, where `AdminMobileNav` carries the same
 * links instead. It is a `<nav>` with an accessible name, so a screen reader
 * user can jump to it directly and can tell it apart from the storefront
 * navigation they may also have used today.
 *
 * ## Why it is dark
 *
 * The storefront is cream and pink and deliberately soft. The admin panel is a
 * tool somebody uses for an hour at a time, and it needs to read as a different
 * place the instant it loads — a chocolate rail against a warm-white workspace
 * does that in one glance, without a second palette. Every colour here is a
 * brand colour; only the proportions change.
 */
export function AdminSidebar() {
  const { user } = useAuth()
  const signOut = useAdminSignOut()

  return (
    <nav className="admin-sidebar" aria-label="Admin">
      <div className="admin-sidebar__brand">
        <Logo
          to="/admin"
          label="Urja's Bakehouse admin — dashboard"
          size="sm"
          className="admin-sidebar__logo"
        />
        <p className="admin-sidebar__eyebrow">Admin</p>
      </div>

      <div className="admin-sidebar__scroll">
        <AdminNav variant="sidebar" />
      </div>

      <div className="admin-sidebar__foot">
        {user ? (
          <div className="admin-sidebar__account">
            <p className="admin-sidebar__name">{user.name || user.email}</p>
            {user.name ? <p className="admin-sidebar__email">{user.email}</p> : null}
          </div>
        ) : null}

        {/*
          A button, not a link: signing out is an action with a side effect, and
          a link that ends your session is something browsers are entitled to
          prefetch.
        */}
        <button type="button" className="admin-sidebar__signout" onClick={signOut}>
          <SignOutIcon className="admin-sidebar__signout-icon" />
          Sign out
        </button>
      </div>
    </nav>
  )
}
