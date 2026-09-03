import { NavLink, Outlet } from 'react-router-dom'

import { LoadingBoundary } from '@/components/feedback/LoadingBoundary'
import { Container } from '@/components/layout/Container'

import './sidebar-layout.css'

const ADMIN_NAV = [{ to: '/admin', label: 'Dashboard', end: true }] as const

/**
 * Shell for the admin panel.
 *
 * `RequireAdmin` wraps this route in the router, so anything rendered here can
 * assume a verified member of the `admins` team — but only in the sense that
 * the *browser* was told so. Access is enforced by Appwrite's collection and
 * bucket permissions, which check the same team membership server-side on every
 * write. This layout is a shell, never a boundary.
 */
export function AdminLayout() {
  return (
    <Container width="full">
      <div className="sidebar-layout">
        <nav className="sidebar-layout__nav" aria-label="Admin">
          <p className="sidebar-layout__heading">Admin</p>
          <ul className="sidebar-layout__list" role="list">
            {ADMIN_NAV.map((item) => (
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
