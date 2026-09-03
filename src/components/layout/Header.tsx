import { useRef, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'

import { PRIMARY_NAV } from '@/app/navigation'
import { CartIcon, MenuIcon, SearchIcon, UserIcon } from '@/components/icons'
import { IconButton } from '@/components/ui'
import { CartDrawer } from '@/features/cart/components/CartDrawer'
import { useCartCount } from '@/features/cart/hooks/useCart'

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
            <IconButton
              label="Search"
              variant="ghost"
              className="site-header__action"
              {...(onSearchClick ? { onClick: onSearchClick } : {})}
            >
              <SearchIcon />
            </IconButton>

            <Link to="/account" className="site-header__action-link" aria-label="My account">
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
