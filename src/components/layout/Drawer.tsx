import { useRef } from 'react'
import type { ReactNode, RefObject } from 'react'

import { useDialogBehavior } from './useDialogBehavior'

import './drawer.css'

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
 * The dialog behaviour — focus trap, Escape, scroll lock, focus return — lives
 * in `useDialogBehavior`, shared with `Modal`. This component owns the slide-in
 * presentation and nothing else.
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

  useDialogBehavior({ open, onClose, panelRef, returnFocusTo, closeOnNavigate })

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
