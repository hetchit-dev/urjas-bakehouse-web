import { NavLink } from 'react-router-dom'

import { CloseIcon, SparkleIcon, UserIcon } from '@/components/icons'
import { IconButton } from '@/components/ui'
import { PRIMARY_NAV, SHOP_NAV } from '@/app/navigation'
import { useAdminAccess } from '@/features/auth/hooks/useAdminAccess'

import { Drawer } from './Drawer'
import { Logo } from './Logo'

import './mobile-nav.css'

interface MobileNavProps {
  open: boolean
  onClose: () => void
  /** The control that opened the drawer, so focus can be handed back to it. */
  returnFocusTo?: React.RefObject<HTMLElement | null>
}

/**
 * Slide-in navigation drawer for small screens.
 *
 * The dialog behaviour — focus trap, Escape, scroll lock, focus return —
 * belongs to `Drawer`; this supplies only the contents. `closeOnNavigate`
 * matters here because every link inside navigates: tapping one should not
 * leave the drawer standing open over the page it just opened.
 */
export function MobileNav({ open, onClose, returnFocusTo }: MobileNavProps) {
  const { isAdmin } = useAdminAccess()

  return (
    <Drawer
      open={open}
      onClose={onClose}
      label="Site menu"
      closeOnNavigate
      className="mobile-nav__panel"
      {...(returnFocusTo ? { returnFocusTo } : {})}
    >
      <div className="mobile-nav__head">
        <Logo size="sm" />
        <IconButton label="Close menu" onClick={onClose} variant="ghost">
          <CloseIcon />
        </IconButton>
      </div>

      <nav className="mobile-nav__nav" aria-label="Main">
        <ul className="mobile-nav__list" role="list">
          {PRIMARY_NAV.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.end ?? false}
                className={({ isActive }) =>
                  isActive ? 'mobile-nav__link mobile-nav__link--active' : 'mobile-nav__link'
                }
              >
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mobile-nav__section">
        <h2 className="mobile-nav__heading">Shop by category</h2>
        <ul className="mobile-nav__list mobile-nav__list--compact" role="list">
          {SHOP_NAV.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                className={({ isActive }) =>
                  isActive
                    ? 'mobile-nav__sublink mobile-nav__sublink--active'
                    : 'mobile-nav__sublink'
                }
              >
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </div>

      <div className="mobile-nav__foot">
        <NavLink to="/account" className="mobile-nav__account">
          <UserIcon className="mobile-nav__account-icon" />
          My Account
        </NavLink>

        {/* Same rule as the header: rendered only on a confirmed membership,
            and never a substitute for the server-side permission check. */}
        {isAdmin ? (
          <NavLink to="/admin" className="mobile-nav__account mobile-nav__account--admin">
            <SparkleIcon className="mobile-nav__account-icon" />
            Admin panel
          </NavLink>
        ) : null}
      </div>
    </Drawer>
  )
}
