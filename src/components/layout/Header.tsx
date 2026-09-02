import { NavLink, Link } from 'react-router-dom'

import { Container } from './Container'

import './header.css'

const NAV_ITEMS = [
  { to: '/shop', label: 'Shop' },
  { to: '/cakes', label: 'Cakes' },
  { to: '/about', label: 'About Us' },
  { to: '/contact', label: 'Contact' },
] as const

/**
 * Site header. Structural for now — search, the account menu, the cart badge
 * and the mobile navigation drawer arrive with their own features.
 */
export function Header() {
  return (
    <header className="site-header">
      <Container>
        <div className="site-header__inner">
          <Link to="/" className="site-header__brand">
            Urja&rsquo;s Bakehouse
          </Link>

          <nav className="site-header__nav" aria-label="Main">
            <ul className="site-header__list" role="list">
              {NAV_ITEMS.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    className={({ isActive }) =>
                      isActive ? 'site-header__link site-header__link--active' : 'site-header__link'
                    }
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className="site-header__actions">
            <Link to="/account" className="site-header__link">
              Account
            </Link>
            <Link to="/cart" className="site-header__link">
              Cart
            </Link>
          </div>
        </div>
      </Container>
    </header>
  )
}
