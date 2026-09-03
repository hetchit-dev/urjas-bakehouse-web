import { useRef, useState } from 'react'
import { Outlet, ScrollRestoration } from 'react-router-dom'

import { LoadingBoundary } from '@/components/feedback/LoadingBoundary'
import { AdminHeader } from '@/features/admin/components/AdminHeader'
import { AdminMobileNav } from '@/features/admin/components/AdminMobileNav'
import { AdminSidebar } from '@/features/admin/components/AdminSidebar'

import { useRouteChangeFocus } from '../useRouteChangeFocus'

import './admin-layout.css'

/**
 * The admin panel's shell: navigation rail, top bar, and the content region
 * every admin screen renders into.
 *
 * ## It is not inside the storefront layout
 *
 * `/admin` is a **top-level route**, a sibling of `/` rather than a child of
 * it. Nesting it under `RootLayout` would wrap every admin screen in the
 * storefront header, the cart drawer and the marketing footer — chrome that is
 * wrong for a tool, and a cart badge that means nothing to somebody processing
 * orders. The cost of the split is that the skip link, focus management and
 * scroll restoration are set up twice; that is the correct trade, and each is
 * one line.
 *
 * ## Access
 *
 * `RequireAdmin` wraps this route in the router, so anything rendered here can
 * assume a verified member of the `admins` team — but only in the sense that
 * the *browser* was told so. Enforcement is Appwrite's collection and bucket
 * permissions, checked server-side on every write. This layout is a shell,
 * never a boundary. See docs/APPWRITE_SETUP.md §9.
 *
 * ## Responsiveness
 *
 * One rail, one bar, one content column. Above `lg` the rail is a sticky column
 * beside the content; below it the rail is gone and the same links live in a
 * drawer behind the menu button. There is no in-between state where a
 * half-width rail squeezes the content — that layout looks deliberate in a
 * mockup and is unusable on a tablet in a kitchen.
 */
export function AdminLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const mainRef = useRef<HTMLElement>(null)

  useRouteChangeFocus(mainRef)

  return (
    <div className="admin-shell">
      <a className="skip-link" href="#admin-main">
        Skip to content
      </a>

      <AdminSidebar />

      <div className="admin-shell__body">
        <AdminHeader
          menuOpen={menuOpen}
          menuButtonRef={menuButtonRef}
          onMenuClick={() => {
            setMenuOpen(true)
          }}
        />

        <main id="admin-main" ref={mainRef} tabIndex={-1} className="admin-shell__main">
          <LoadingBoundary label="Loading">
            <Outlet />
          </LoadingBoundary>
        </main>
      </div>

      <AdminMobileNav
        open={menuOpen}
        returnFocusTo={menuButtonRef}
        onClose={() => {
          setMenuOpen(false)
        }}
      />

      <ScrollRestoration />
    </div>
  )
}
