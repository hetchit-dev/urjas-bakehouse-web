import { NavLink, Outlet } from 'react-router-dom'

import { LoadingBoundary } from '@/components/feedback/LoadingBoundary'
import { Container } from '@/components/layout/Container'

import './sidebar-layout.css'

const ACCOUNT_NAV = [
  { to: '/account', label: 'Dashboard', end: true },
  { to: '/account/orders', label: 'My Orders', end: false },
  { to: '/account/profile', label: 'Profile', end: false },
] as const

/**
 * Shell for the signed-in customer area. The auth guard wraps this route once
 * authentication lands — right now it is presentational only.
 */
export function AccountLayout() {
  return (
    <Container>
      <div className="sidebar-layout">
        <nav className="sidebar-layout__nav" aria-label="Account">
          <p className="sidebar-layout__heading">My Account</p>
          <ul className="sidebar-layout__list" role="list">
            {ACCOUNT_NAV.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    isActive
                      ? 'sidebar-layout__link sidebar-layout__link--active'
                      : 'sidebar-layout__link'
                  }
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="sidebar-layout__content">
          <LoadingBoundary>
            <Outlet />
          </LoadingBoundary>
        </div>
      </div>
    </Container>
  )
}
