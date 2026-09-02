import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'

/**
 * Moves focus to the main landmark after a client-side navigation.
 *
 * Without this, a screen-reader or keyboard user stays focused wherever they
 * were before the link click while the page content changes underneath them.
 * The initial page load is skipped — the browser already places focus at the
 * top of the document.
 */
export function useRouteChangeFocus(target: React.RefObject<HTMLElement | null>) {
  const { pathname } = useLocation()
  const isInitialRender = useRef(true)

  useEffect(() => {
    if (isInitialRender.current) {
      isInitialRender.current = false
      return
    }

    target.current?.focus()
  }, [pathname, target])
}
