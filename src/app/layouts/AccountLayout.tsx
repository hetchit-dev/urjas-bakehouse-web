import { NavLink, Outlet, useNavigate } from 'react-router-dom'

import { LoadingBoundary } from '@/components/feedback/LoadingBoundary'
import { Container } from '@/components/layout/Container'
import { Button } from '@/components/ui'
import { useAuth } from '@/features/auth/hooks/useAuth'

import './sidebar-layout.css'

const ACCOUNT_NAV = [
  { to: '/account', label: 'Dashboard', end: true },
  { to: '/account/orders', label: 'My Orders', end: false },
  { to: '/account/profile', label: 'Profile', end: false },
] as const

/**
 * Shell for the signed-in customer area.
 *
 * `RequireAuth` wraps this route in the router, so anything rendered here can
 * assume there is a signed-in customer.
 *
 * Signing out sends the customer home rather than leaving them on a page they
 * can no longer see — which would immediately bounce them to the login form and
 * look like an error.
 */
export function AccountLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    await logout()
    void navigate('/', { replace: true })
  }

  return (
    <Container>
      <div className="sidebar-layout">
        <nav className="sidebar-layout__nav" aria-label="Account">
          <p className="sidebar-layout__heading">My Account</p>
          {user ? <p className="sidebar-layout__user">{user.name || user.email}</p> : null}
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

          <Button
            variant="ghost"
            size="sm"
            className="sidebar-layout__signout"
            onClick={() => {
              void handleLogout()
            }}
          >
            Sign out
          </Button>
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
