import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react'

import type { ButtonVariant } from './buttonStyles'

import './icon-button.css'

export type IconButtonSize = 'sm' | 'md' | 'lg'

interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className'> {
  /** The icon. Always hidden from assistive technology — `label` carries the meaning. */
  children: ReactNode
  /**
   * Accessible name, required. An icon-only control with no name is invisible
   * to screen readers, so this is not optional.
   */
  label: string
  variant?: ButtonVariant
  size?: IconButtonSize
  /** Circular by default; square suits toolbar and table-row actions. */
  shape?: 'circle' | 'square'
  className?: string
  ref?: Ref<HTMLButtonElement>
}

/**
 * A square/circular button containing only an icon.
 *
 * `label` becomes both the accessible name and the native tooltip, so the
 * control is understandable by pointer, keyboard and screen reader alike.
 */
export function IconButton({
  children,
  label,
  variant = 'ghost',
  size = 'md',
  shape = 'circle',
  type = 'button',
  className,
  ref,
  ...rest
}: IconButtonProps) {
  const classes = [
    'icon-btn',
    `icon-btn--${variant}`,
    `icon-btn--${size}`,
    `icon-btn--${shape}`,
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <button {...rest} ref={ref} type={type} className={classes} aria-label={label} title={label}>
      <span className="icon-btn__icon" aria-hidden="true">
        {children}
      </span>
    </button>
  )
}
