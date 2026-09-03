import { useId, useRef } from 'react'
import type { ReactNode, RefObject } from 'react'

import { CloseIcon } from '@/components/icons'
import { useDialogBehavior } from '@/components/layout/useDialogBehavior'

import { IconButton } from './IconButton'

import './modal.css'

interface ModalProps {
  open: boolean
  onClose: () => void
  /** Shown as the dialog's heading and used as its accessible name. */
  title: string
  /** Optional line under the title. */
  description?: string
  children: ReactNode
  /** Buttons along the bottom. Put the confirming action last. */
  footer?: ReactNode
  size?: 'sm' | 'md' | 'lg'
  /** The control that opened it, so focus can be handed back on close. */
  returnFocusTo?: RefObject<HTMLElement | null>
  /**
   * Blocks dismissal by scrim click and Escape. Use only while a submission is
   * in flight, where closing would leave somebody unsure whether it saved.
   */
  dismissible?: boolean
  className?: string
}

/**
 * A centred modal dialog.
 *
 * Shares its behaviour with `Drawer` through `useDialogBehavior`, so focus
 * trapping, Escape, scroll locking and focus return work identically in both.
 * Only the presentation differs — a drawer slides in from the edge for
 * navigation and browsing, a modal sits in the middle for a decision that has
 * to be made before anything else continues.
 *
 * The title is a required prop and doubles as the accessible name, via
 * `aria-labelledby` rather than `aria-label`, so the name a screen reader
 * announces is literally the heading on the screen.
 *
 * Only mounted while open, so nothing inside is in the tab order behind a
 * closed dialog.
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
  returnFocusTo,
  dismissible = true,
  className,
}: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  const reactId = useId()
  const titleId = `modal-title-${reactId}`
  const descriptionId = `modal-description-${reactId}`

  useDialogBehavior({
    open,
    onClose: dismissible ? onClose : () => undefined,
    panelRef,
    returnFocusTo,
  })

  if (!open) return null

  return (
    <div className="modal">
      <div
        className="modal__scrim"
        aria-hidden="true"
        {...(dismissible ? { onClick: onClose } : {})}
      />

      <div
        ref={panelRef}
        className={['modal__panel', `modal__panel--${size}`, className].filter(Boolean).join(' ')}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        {...(description ? { 'aria-describedby': descriptionId } : {})}
      >
        <header className="modal__head">
          <div className="modal__heading">
            <h2 id={titleId} className="modal__title">
              {title}
            </h2>
            {description ? (
              <p id={descriptionId} className="modal__description">
                {description}
              </p>
            ) : null}
          </div>

          {dismissible ? (
            <IconButton label="Close" variant="ghost" onClick={onClose}>
              <CloseIcon />
            </IconButton>
          ) : null}
        </header>

        <div className="modal__body">{children}</div>

        {footer ? <footer className="modal__foot">{footer}</footer> : null}
      </div>
    </div>
  )
}
