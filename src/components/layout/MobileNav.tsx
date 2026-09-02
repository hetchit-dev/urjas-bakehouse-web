import { useEffect, useRef } from 'react'
import { NavLink, useLocation } from 'react-router-dom'

import { CloseIcon, UserIcon } from '@/components/icons'
import { IconButton } from '@/components/ui'
import { PRIMARY_NAV, SHOP_NAV } from '@/app/navigation'

import { Logo } from './Logo'

import './mobile-nav.css'

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

interface MobileNavProps {
  open: boolean
  onClose: () => void
  /** The control that opened the drawer, so focus can be handed back to it. */
  returnFocusTo?: React.RefObject<HTMLElement | null>
}

/**
 * Slide-in navigation drawer for small screens.
 *
 * Implements the dialog pattern by hand rather than reaching for a library:
 * focus moves in on open and returns to the trigger on close, Tab is trapped
 * inside, Escape closes, the page behind cannot scroll, and a route change
 * dismisses it. The drawer is only mounted while open, so nothing inside it is
 * reachable by keyboard when it is closed.
 */
export function MobileNav({ open, onClose, returnFocusTo }: MobileNavProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  const { pathname } = useLocation()
  const lastPathRef = useRef(pathname)

  /*
   * Dismiss on navigation — tapping a link should not leave the drawer open,
   * and neither should a browser back/forward. Comparing against the previous
   * path means the effect can depend on everything it uses honestly, and still
   * only fires on a real route change rather than on every re-render.
   */
  useEffect(() => {
    if (lastPathRef.current !== pathname) {
      lastPathRef.current = pathname
      onClose()
    }
  }, [pathname, onClose])

  // Move focus in, and hand it back to the trigger on close.
  useEffect(() => {
    if (!open) return

    const previouslyFocused = (returnFocusTo?.current ?? document.activeElement) as HTMLElement | null

    const firstFocusable = panelRef.current?.querySelector<HTMLElement>(FOCUSABLE)
    firstFocusable?.focus()

    return () => {
      previouslyFocused?.focus?.()
    }
  }, [open, returnFocusTo])

  // Escape to close, and keep Tab inside the panel.
  useEffect(() => {
    if (!open) return

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
        return
      }

      if (event.key !== 'Tab') return

      const focusables = panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE)
      if (!focusables || focusables.length === 0) return

      const first = focusables[0]
      const last = focusables[focusables.length - 1]
      if (!first || !last) return

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open, onClose])

  // Lock the page behind the drawer. The padding compensates for the scrollbar
  // disappearing, which would otherwise shift the whole layout sideways.
  useEffect(() => {
    if (!open) return

    const { body } = document
    const previousOverflow = body.style.overflow
    const previousPadding = body.style.paddingRight
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth

    body.style.overflow = 'hidden'
    if (scrollbarWidth > 0) body.style.paddingRight = `${scrollbarWidth}px`

    return () => {
      body.style.overflow = previousOverflow
      body.style.paddingRight = previousPadding
    }
  }, [open])

  if (!open) return null

  return (
    <div className="mobile-nav">
      {/* Clicking the backdrop closes. Keyboard users have Escape and the close
          button, so this does not need to be focusable. */}
      <div className="mobile-nav__scrim" onClick={onClose} aria-hidden="true" />

      <div
        ref={panelRef}
        className="mobile-nav__panel"
        role="dialog"
        aria-modal="true"
        aria-label="Site menu"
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
        </div>
      </div>
    </div>
  )
}
