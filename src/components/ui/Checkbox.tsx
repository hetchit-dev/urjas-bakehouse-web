import type { InputHTMLAttributes, ReactNode, Ref } from 'react'
import { useEffect, useId, useRef } from 'react'

import './choice.css'

type NativeCheckboxProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'id' | 'type' | 'className' | 'aria-describedby'
>

interface CheckboxProps extends NativeCheckboxProps {
  /** The visible label text next to the control. */
  label: ReactNode
  /** Secondary line under the label. */
  description?: string
  error?: string
  /** Renders the mixed state. Only meaningful for a "select all" control. */
  indeterminate?: boolean
  className?: string
  ref?: Ref<HTMLInputElement>
}

/**
 * A native checkbox with a visible label.
 *
 * The input stays a real `<input type="checkbox">` — visually hidden but never
 * `display: none` — so it keeps keyboard behaviour, form participation and
 * screen reader announcements. The tick is drawn on the adjacent box.
 */
export function Checkbox({
  label,
  description,
  error,
  indeterminate = false,
  disabled,
  className,
  ref,
  ...rest
}: CheckboxProps) {
  const reactId = useId()
  const id = `checkbox-${reactId}`
  const descriptionId = `${id}-description`
  const errorId = `${id}-error`
  const innerRef = useRef<HTMLInputElement>(null)

  // `indeterminate` is a DOM property with no HTML attribute equivalent.
  useEffect(() => {
    if (innerRef.current) {
      innerRef.current.indeterminate = indeterminate
    }
  }, [indeterminate])

  const describedBy = [description ? descriptionId : null, error ? errorId : null]
    .filter(Boolean)
    .join(' ')

  const classes = [
    'choice',
    'choice--checkbox',
    disabled ? 'choice--disabled' : null,
    error ? 'choice--invalid' : null,
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={classes}>
      <div className="choice__row">
        <input
          {...rest}
          ref={(node) => {
            innerRef.current = node
            if (typeof ref === 'function') ref(node)
            else if (ref) ref.current = node
          }}
          id={id}
          type="checkbox"
          disabled={disabled}
          className="choice__input"
          aria-describedby={describedBy.length > 0 ? describedBy : undefined}
          aria-invalid={error ? true : undefined}
        />

        <span className="choice__box" aria-hidden="true">
          <svg className="choice__tick" viewBox="0 0 16 16" fill="none">
            <path
              d="m3.5 8.5 3 3 6-7"
              stroke="currentColor"
              strokeWidth="2.25"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span className="choice__dash" />
        </span>

        <label htmlFor={id} className="choice__label">
          {label}
        </label>
      </div>

      {description ? (
        <p id={descriptionId} className="choice__description">
          {description}
        </p>
      ) : null}

      {error ? (
        <p id={errorId} className="choice__error">
          <span aria-hidden="true">⚠</span> {error}
        </p>
      ) : null}
    </div>
  )
}
