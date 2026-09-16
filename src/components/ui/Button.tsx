import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react'

import { buttonClassName } from './buttonStyles'
import type { ButtonSize, ButtonVariant } from './buttonStyles'

import './button.css'

interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className'> {
  children: ReactNode
  variant?: ButtonVariant
  size?: ButtonSize
  /** Stretches the button to the width of its container. */
  fullWidth?: boolean
  /**
   * Shows a spinner and blocks interaction. The button stays focusable and is
   * marked `aria-busy` so screen readers announce the change, rather than
   * disappearing from the tab order mid-action.
   */
  loading?: boolean
  /** Announced while `loading` is true. */
  loadingLabel?: string
  /** Decorative element before the label. Hidden from assistive technology. */
  iconStart?: ReactNode
  /** Decorative element after the label. Hidden from assistive technology. */
  iconEnd?: ReactNode
  className?: string
  ref?: Ref<HTMLButtonElement>
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  loading = false,
  loadingLabel = 'Working',
  iconStart,
  iconEnd,
  disabled = false,
  type = 'button',
  className,
  ref,
  ...rest
}: ButtonProps) {
  return (
    <button
      {...rest}
      ref={ref}
      type={type}
      className={buttonClassName({ variant, size, fullWidth, className })}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
    >
      {loading ? (
        <>
          <span className="btn__spinner" aria-hidden="true" />
          <span className="btn__sr-only">{loadingLabel}</span>
        </>
      ) : null}

      {!loading && iconStart ? (
        <span className="btn__icon" aria-hidden="true">
          {iconStart}
        </span>
      ) : null}

      <span className="btn__label">{children}</span>

      {!loading && iconEnd ? (
        <span className="btn__icon btn__icon--end" aria-hidden="true">
          {iconEnd}
        </span>
      ) : null}
    </button>
  )
}
