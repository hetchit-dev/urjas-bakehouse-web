import type { ReactNode, RefObject } from 'react'

import { Button } from './Button'
import { Modal } from './Modal'

import './confirm-dialog.css'

interface ConfirmDialogProps {
  open: boolean
  onCancel: () => void
  onConfirm: () => void
  title: string
  /**
   * What will happen, in plain words. Name the thing being acted on — "Delete
   * Brownies?" is answerable, "Are you sure?" is not.
   */
  description: string
  /** Extra detail: a count, a consequence, a list of what will be affected. */
  children?: ReactNode
  confirmLabel: string
  cancelLabel?: string
  /** `danger` for anything irreversible. */
  tone?: 'primary' | 'danger'
  /** Shows a spinner on the confirm button and blocks dismissal. */
  busy?: boolean
  busyLabel?: string
  /** Shown above the buttons when the action failed. */
  error?: string | null
  returnFocusTo?: RefObject<HTMLElement | null>
}

/**
 * Asks before something that cannot be taken back.
 *
 * ## The label is the question
 *
 * The confirm button says what it does — "Delete category" — not "OK" or
 * "Yes". Somebody skimming a dialog reads the buttons before the prose, and
 * "Yes" beside a title they did not read is how the wrong thing gets deleted.
 *
 * ## The confirming action is last in the DOM
 *
 * Focus lands on the first focusable element in the panel, which is the
 * dialog's Close button, followed by Cancel. Both are ways out. The confirming
 * button is last — the furthest thing from where focus starts, and where a
 * mouse expects it.
 *
 * ## It cannot be dismissed mid-flight
 *
 * While `busy`, Escape and the scrim stop working. Closing a dialog during a
 * delete leaves somebody with no idea whether it happened, and the list behind
 * it will not have refreshed yet either.
 */
export function ConfirmDialog({
  open,
  onCancel,
  onConfirm,
  title,
  description,
  children,
  confirmLabel,
  cancelLabel = 'Cancel',
  tone = 'primary',
  busy = false,
  busyLabel = 'Working',
  error,
  returnFocusTo,
}: ConfirmDialogProps) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      description={description}
      size="sm"
      dismissible={!busy}
      {...(returnFocusTo ? { returnFocusTo } : {})}
      footer={
        <>
          <Button variant="ghost" onClick={onCancel} disabled={busy}>
            {cancelLabel}
          </Button>
          <Button
            variant={tone === 'danger' ? 'danger' : 'primary'}
            onClick={onConfirm}
            loading={busy}
            loadingLabel={busyLabel}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      {children ? <div className="confirm-dialog__detail">{children}</div> : null}

      {error ? (
        <p className="confirm-dialog__error" role="alert">
          {error}
        </p>
      ) : null}
    </Modal>
  )
}
