import type { LabelHTMLAttributes, ReactNode } from 'react'

import './form-label.css'

interface FormLabelProps extends Omit<LabelHTMLAttributes<HTMLLabelElement>, 'className'> {
  children: ReactNode
  /** Id of the control this labels. Required — a floating label helps nobody. */
  htmlFor: string
  /** Marks the field as required, both visually and for assistive technology. */
  required?: boolean
  /** Adds a muted "Optional" suffix. Use one convention per form, not both. */
  optional?: boolean
  size?: 'sm' | 'md'
  className?: string | undefined
}

/**
 * The label for a form control.
 *
 * The required asterisk is decorative and hidden from screen readers — the
 * control itself carries `required`/`aria-required`, so announcing it twice is
 * noise.
 */
export function FormLabel({
  children,
  htmlFor,
  required = false,
  optional = false,
  size = 'md',
  className,
  ...rest
}: FormLabelProps) {
  const classes = ['form-label', `form-label--${size}`, className].filter(Boolean).join(' ')

  return (
    <label {...rest} htmlFor={htmlFor} className={classes}>
      <span className="form-label__text">{children}</span>
      {required ? (
        <span className="form-label__required" aria-hidden="true">
          *
        </span>
      ) : null}
      {optional && !required ? <span className="form-label__optional">Optional</span> : null}
    </label>
  )
}
