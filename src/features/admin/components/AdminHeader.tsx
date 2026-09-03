import { useLocation, Link } from 'react-router-dom'

import { ExternalLinkIcon, MenuIcon } from '@/components/icons'
import { IconButton } from '@/components/ui'

import { findAdminNavItem } from '../adminNavigation'

import './admin-header.css'

interface AdminHeaderProps {
  onMenuClick: () => void
  menuOpen: boolean
  menuButtonRef?: React.RefObject<HTMLButtonElement | null>
}

/**
 * The bar across the top of the admin panel.
 *
 * ## What it carries, and what it does not
 *
 * It holds the menu button, the name of the section you are in, and a way back
 * to the storefront. It does **not** hold the page title: that is an `h1`
 * rendered by the page itself through `AdminPageHeader`, and a title in a
 * sticky bar would either duplicate it or compete with it.
 *
 * The section name here is the *orientation* cue that the sidebar gives on
 * desktop and cannot give on a phone — which is why it is marked
 * `aria-hidden`: the page's own `h1` already announces where you are, and
 * hearing the section name twice on every navigation is noise.
 *
 * ## "View storefront"
 *
 * Staff switch between the panel and the live shop constantly — checking that a
 * price reads correctly, that a photo is the right way up. Without a link they
 * would edit the URL by hand. It stays in the same tab: opening new tabs on
 * somebody's behalf is a decision that belongs to them, and the back button
 * already does the right thing.
 */
export function AdminHeader({ onMenuClick, menuOpen, menuButtonRef }: AdminHeaderProps) {
  const { pathname } = useLocation()
  const section = findAdminNavItem(pathname)

  return (
    <header className="admin-header">
      <div className="admin-header__left">
        <IconButton
          {...(menuButtonRef ? { ref: menuButtonRef } : {})}
          label="Open admin menu"
          variant="ghost"
          className="admin-header__menu"
          aria-expanded={menuOpen}
          aria-haspopup="dialog"
          onClick={onMenuClick}
        >
          <MenuIcon />
        </IconButton>

        <p className="admin-header__section" aria-hidden="true">
          {section?.label ?? 'Admin'}
        </p>
      </div>

      <div className="admin-header__right">
        <Link to="/" className="admin-header__storefront">
          <ExternalLinkIcon className="admin-header__storefront-icon" />
          <span className="admin-header__storefront-label">View storefront</span>
        </Link>
      </div>
    </header>
  )
}
