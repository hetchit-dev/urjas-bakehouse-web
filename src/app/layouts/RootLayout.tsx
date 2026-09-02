import { useRef } from 'react'
import { Outlet, ScrollRestoration } from 'react-router-dom'

import { LoadingBoundary } from '@/components/feedback/LoadingBoundary'
import { Footer } from '@/components/layout/Footer'
import { Header } from '@/components/layout/Header'

import { useRouteChangeFocus } from '../useRouteChangeFocus'

/**
 * The shell every page renders inside: header, main region, footer.
 *
 * `ScrollRestoration` gives new navigations a scroll-to-top and restores the
 * previous offset on back/forward. It respects `prefers-reduced-motion` through
 * the reset stylesheet.
 */
export function RootLayout() {
  const mainRef = useRef<HTMLElement>(null)
  useRouteChangeFocus(mainRef)

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <Header />

      <main id="main" ref={mainRef} tabIndex={-1} className="app-shell__main">
        <LoadingBoundary>
          <Outlet />
        </LoadingBoundary>
      </main>

      <Footer />

      <ScrollRestoration />
    </div>
  )
}
