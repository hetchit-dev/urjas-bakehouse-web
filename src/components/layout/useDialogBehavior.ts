import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'
import { useLocation } from 'react-router-dom'

/**
 * Everything that makes an element behave like a modal dialog: focus moves in
 * on open and returns to the trigger on close, Tab is trapped inside, Escape
 * closes, and the page behind cannot scroll.
 *
 * Extracted from `Drawer` when the confirmation modal needed the same thing.
 * Two hand-rolled focus traps is two chances to get one subtly wrong, and the
 * one that is wrong is always the one used least — which, for a dialog that
 * only appears before a deletion, is exactly the one somebody is relying on to
 * not lose their place.
 *
 * The caller owns the markup, including `role="dialog"`, `aria-modal` and the
 * accessible name. This hook owns the behaviour.
 */

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

interface DialogBehaviorOptions {
  open: boolean
  onClose: () => void
  /** The dialog panel. Focus is trapped inside it. */
  panelRef: RefObject<HTMLElement | null>
  /** The control that opened it, so focus can be handed back on close. */
  returnFocusTo?: RefObject<HTMLElement | null> | undefined
  /** Dismiss when the route changes. On for navigation drawers. */
  closeOnNavigate?: boolean
}

export function useDialogBehavior({
  open,
  onClose,
  panelRef,
  returnFocusTo,
  closeOnNavigate = false,
}: DialogBehaviorOptions): void {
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
  }, [open, returnFocusTo, panelRef])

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
  }, [open, onClose, panelRef])

  // Lock the page behind the dialog. The padding compensates for the scrollbar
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
}
