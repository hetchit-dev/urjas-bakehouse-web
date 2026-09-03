import { useRef, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'

import { PRIMARY_NAV } from '@/app/navigation'
import { CartIcon, MenuIcon, SearchIcon, UserIcon } from '@/components/icons'
import { IconButton } from '@/components/ui'
import { CartDrawer } from '@/features/cart/components/CartDrawer'
import { useCartCount } from '@/features/cart/hooks/useCart'
import { useAdminAccess } from '@/features/auth/hooks/useAdminAccess'
import { useAuth } from '@/features/auth/hooks/useAuth'

import { Container } from './Container'
import { Logo } from './Logo'
import { MobileNav } from './MobileNav'

import './header.css'

interface HeaderProps {
  /**
   * Opens search. Not wired yet — the button exists so the layout is final and
   * the integration point is obvious, per the current scope.
   */
  onSearchClick?: () => void
}

/**
 * The public site header: brand, primary navigation, and the search / account /
 * cart actions.
 *
 * Sticky at every width. Navigation collapses into a drawer below the `lg`
 * breakpoint; the drawer is only mounted while open, so its links are never
 * silently in the tab order behind the closed menu.
 */
export function Header({ onSearchClick }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [cartOpen, setCartOpen] = useState(false)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const cartButtonRef = useRef<HTMLButtonElement>(null)
  const cartCount = useCartCount()
  const { isAuthenticated, user } = useAuth()
  const { isAdmin } = useAdminAccess()

  return (
    <header className="site-header">
      <Container>
        <div className="site-header__inner">
          <Logo />

          <nav className="site-header__nav" aria-label="Main">
            <ul className="site-header__list" role="list">
              {PRIMARY_NAV.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end ?? false}
                    className={({ isActive }) =>
                      isActive
                        ? 'site-header__link site-header__link--active'
                        : 'site-header__link'
                    }
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className="site-header__actions">
            {/*
              Shown only once the server has confirmed team membership. Pending
              and failed checks both render nothing, so the link never flashes
              in and out while the answer is loading.

              Hiding it is a courtesy, not a control. Anyone may type /admin;
              they will simply find nothing there that works, because Appwrite
              refuses the writes rather than because this link is absent.
            */}
            {isAdmin ? (
              <NavLink
                to="/admin"
                className={({ isActive }) =>
                  isActive
                    ? 'site-header__admin site-header__admin--active'
                    : 'site-header__admin'
                }
              >
                Admin
              </NavLink>
            ) : null}

            <IconButton
              label="Search"
              variant="ghost"
              className="site-header__action"
              {...(onSearchClick ? { onClick: onSearchClick } : {})}
            >
              <SearchIcon />
            </IconButton>

            {/*
              The destination differs by state, and so does the label: "My
              account" on a link that leads to a sign-in form is a small lie,
              and a screen reader user has no other cue.
            */}
            <Link
              to={isAuthenticated ? '/account' : '/login'}
              className="site-header__action-link"
              aria-label={
                isAuthenticated
                  ? `My account${user ? `, signed in as ${user.name || user.email}` : ''}`
                  : 'Sign in'
              }
            >
              <UserIcon />
            </Link>

            {/*
              A button, not a link: it opens the cart drawer rather than
              navigating, and the drawer links through to /cart for anyone who
              wants the full page.

              The count is part of the accessible name rather than a bare number
              floating beside it, so a screen reader announces "Cart, 2 items"
              instead of "Cart" followed by "2".
            */}
            <button
              ref={cartButtonRef}
              type="button"
              className="site-header__action-link site-header__cart"
              aria-label={
                cartCount === 1 ? 'Cart, 1 item' : `Cart, ${String(cartCount)} items`
              }
              aria-expanded={cartOpen}
              aria-haspopup="dialog"
              onClick={() => {
                setCartOpen(true)
              }}
            >
              <CartIcon />
              {cartCount > 0 ? (
                <span className="site-header__badge" aria-hidden="true">
                  {cartCount > 99 ? '99+' : cartCount}
                </span>
              ) : null}
            </button>

            <IconButton
              ref={menuButtonRef}
              label="Open menu"
              variant="ghost"
              className="site-header__menu-button"
              aria-expanded={menuOpen}
              aria-haspopup="dialog"
              onClick={() => {
                setMenuOpen(true)
              }}
            >
              <MenuIcon />
            </IconButton>
          </div>
        </div>
      </Container>

      <MobileNav
        open={menuOpen}
        returnFocusTo={menuButtonRef}
        onClose={() => {
          setMenuOpen(false)
        }}
      />

      <CartDrawer
        open={cartOpen}
        returnFocusTo={cartButtonRef}
        onClose={() => {
          setCartOpen(false)
        }}
      />
    </header>
  )
}
