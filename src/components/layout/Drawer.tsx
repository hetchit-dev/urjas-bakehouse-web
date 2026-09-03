import { useEffect, useRef } from 'react'
import type { ReactNode, RefObject } from 'react'
import { useLocation } from 'react-router-dom'

import './drawer.css'

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

interface DrawerProps {
  open: boolean
  onClose: () => void
  /** Names the dialog for assistive technology. Required. */
  label: string
  children: ReactNode
  /** The control that opened it, so focus can be handed back on close. */
  returnFocusTo?: RefObject<HTMLElement | null>
  /** Dismiss when the route changes. On for navigation drawers. */
  closeOnNavigate?: boolean
  className?: string
}

/**
 * A slide-in panel that behaves like a modal dialog.
 *
 * The dialog pattern is implemented here once and shared, rather than in each
 * drawer: focus moves in on open and returns to the trigger on close, Tab is
 * trapped inside, Escape closes, the page behind cannot scroll, and clicking
 * the scrim dismisses. Two hand-rolled copies of this is two chances to get the
 * focus trap subtly wrong.
 *
 * The panel is only mounted while open, so nothing inside is reachable by
 * keyboard when it is closed — the failure that makes an invisible drawer a
 * keyboard trap.
 *
 * `<dialog>` is deliberately not used: its top-layer rendering and default
 * backdrop fight the slide-in animation and the scrim styling, and its focus
 * behaviour still needs the same handling to return focus predictably.
 */
export function Drawer({
  open,
  onClose,
  label,
  children,
  returnFocusTo,
  closeOnNavigate = false,
  className,
}: DrawerProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  const { pathname } = useLocation()
  const lastPathRef = useRef(pathname)

  /*
   * Comparing against the previous path means the effect can depend on
   * everything it uses honestly and still only fire on a real route change,
   * rather than on every re-render.
   */
  useEffect(() => {
    if (!closeOnNavigate) return
    if (lastPathRef.current !== pathname) {
      lastPathRef.current = pathname
      onClose()
    }
  }, [pathname, onClose, closeOnNavigate])

  useEffect(() => {
    if (!open) return

    const previouslyFocused = (returnFocusTo?.current ??
      document.activeElement) as HTMLElement | null

    panelRef.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus()

    return () => {
      previouslyFocused?.focus?.()
    }
  }, [open, returnFocusTo])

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
    if (scrollbarWidth > 0) body.style.paddingRight = `${String(scrollbarWidth)}px`

    return () => {
      body.style.overflow = previousOverflow
      body.style.paddingRight = previousPadding
    }
  }, [open])

  if (!open) return null

  return (
    <div className="drawer">
      {/* Clicking the backdrop closes. Keyboard users have Escape and the close
          button, so this does not need to be focusable. */}
      <div className="drawer__scrim" onClick={onClose} aria-hidden="true" />

      <div
        ref={panelRef}
        className={['drawer__panel', className].filter(Boolean).join(' ')}
        role="dialog"
        aria-modal="true"
        aria-label={label}
      >
        {children}
      </div>
    </div>
  )
}
