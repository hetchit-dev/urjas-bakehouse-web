import type { InputHTMLAttributes, ReactNode, Ref } from 'react'
import { useId } from 'react'

import './choice.css'

type NativeRadioProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'id' | 'type' | 'className' | 'aria-describedby'
>

interface RadioProps extends NativeRadioProps {
  label: ReactNode
  description?: string
  className?: string
  ref?: Ref<HTMLInputElement>
}

/**
 * A single radio button. Always render these inside a `RadioGroup` — a lone
 * radio has no meaning, and the group is what gives it a name and a legend.
 */
export function Radio({ label, description, disabled, className, ref, ...rest }: RadioProps) {
  const reactId = useId()
  const id = `radio-${reactId}`
  const descriptionId = `${id}-description`

  const classes = [
    'choice',
    'choice--radio',
    disabled ? 'choice--disabled' : null,
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={classes}>
      <div className="choice__row">
        <input
          {...rest}
          ref={ref}
          id={id}
          type="radio"
          disabled={disabled}
          className="choice__input"
          aria-describedby={description ? descriptionId : undefined}
        />

        <span className="choice__box" aria-hidden="true">
          <span className="choice__dot" />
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
    </div>
  )
}

interface RadioGroupProps {
  /** Becomes the group's `<legend>`. */
  label: string
  children: ReactNode
  hint?: string
  error?: string
  required?: boolean
  /** Hides the legend visually while keeping it for screen readers. */
  hideLabel?: boolean
  orientation?: 'vertical' | 'horizontal'
  className?: string
}

/**
 * Groups related radios in a `<fieldset>` with a `<legend>`.
 *
 * The fieldset is what tells a screen reader that these options belong
 * together and what question they answer; without it each radio is announced
 * with no context.
 */
export function RadioGroup({
  label,
  children,
  hint,
  error,
  required = false,
  hideLabel = false,
  orientation = 'vertical',
  className,
}: RadioGroupProps) {
  const reactId = useId()
  const id = `radiogroup-${reactId}`
  const hintId = `${id}-hint`
  const errorId = `${id}-error`

  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ')

  const classes = ['radio-group', error ? 'radio-group--invalid' : null, className]
    .filter(Boolean)
    .join(' ')

  return (
    <fieldset
      className={classes}
      aria-describedby={describedBy.length > 0 ? describedBy : undefined}
      aria-invalid={error ? true : undefined}
      aria-required={required || undefined}
    >
      <legend className={hideLabel ? 'radio-group__legend--hidden' : 'radio-group__legend'}>
        {label}
        {required ? (
          <span className="radio-group__required" aria-hidden="true">
            {' '}
            *
          </span>
        ) : null}
      </legend>

      {hint ? (
        <p id={hintId} className="radio-group__hint">
          {hint}
        </p>
      ) : null}

      <div className={`radio-group__options radio-group__options--${orientation}`}>{children}</div>

      {error ? (
        <p id={errorId} className="radio-group__error">
          <span aria-hidden="true">⚠</span> {error}
        </p>
      ) : null}
    </fieldset>
  )
}
