import { CloseIcon, ExternalLinkIcon, SignOutIcon } from '@/components/icons'
import { Drawer } from '@/components/layout/Drawer'
import { IconButton } from '@/components/ui'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { Link } from 'react-router-dom'

import { useAdminSignOut } from '../hooks/useAdminSignOut'
import { AdminNav } from './AdminNav'

import './admin-mobile-nav.css'

interface AdminMobileNavProps {
  open: boolean
  onClose: () => void
  /** The control that opened it, so focus can be handed back on close. */
  returnFocusTo?: React.RefObject<HTMLElement | null>
}

/**
 * The admin navigation on small screens.
 *
 * Built on the same `Drawer` as the storefront menu, so the dialog behaviour —
 * focus trap, Escape, scroll lock, focus return — is the one implementation
 * that has already been got right, rather than a second one written from
 * memory. `closeOnNavigate` matters here because every link navigates: tapping
 * one should not leave the sheet standing open over the page it just opened.
 *
 * Unlike the desktop rail this is light rather than chocolate. A dark sheet
 * covering most of a phone screen is heavy, and the rail's job — being visibly
 * a different place from the storefront — is already done by the time somebody
 * has the menu open.
 */
export function AdminMobileNav({ open, onClose, returnFocusTo }: AdminMobileNavProps) {
  const { user } = useAuth()
  const signOut = useAdminSignOut()

  return (
    <Drawer
      open={open}
      onClose={onClose}
      label="Admin menu"
      closeOnNavigate
      className="admin-mobile-nav"
      {...(returnFocusTo ? { returnFocusTo } : {})}
    >
      <div className="admin-mobile-nav__head">
        <div>
          <p className="admin-mobile-nav__title">Admin</p>
          {user ? <p className="admin-mobile-nav__user">{user.name || user.email}</p> : null}
        </div>
        <IconButton label="Close menu" onClick={onClose} variant="ghost">
          <CloseIcon />
        </IconButton>
      </div>

      <div className="admin-mobile-nav__body">
        <AdminNav variant="drawer" />
      </div>

      <div className="admin-mobile-nav__foot">
        <Link to="/" className="admin-mobile-nav__action">
          <ExternalLinkIcon className="admin-mobile-nav__action-icon" />
          View storefront
        </Link>

        <button type="button" className="admin-mobile-nav__action" onClick={signOut}>
          <SignOutIcon className="admin-mobile-nav__action-icon" />
          Sign out
        </button>
      </div>
    </Drawer>
  )
}
