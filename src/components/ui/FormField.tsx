import type { ReactNode } from 'react'
import { useId } from 'react'

import { FormLabel } from './FormLabel'

import './form-field.css'

export interface FieldAccessibilityProps {
  id: string
  'aria-describedby': string | undefined
  'aria-invalid': true | undefined
  required: boolean | undefined
}

interface FormFieldProps {
  label: string
  /** Receives the ids and ARIA attributes the control must spread onto itself. */
  children: (props: FieldAccessibilityProps) => ReactNode
  /** Guidance shown under the label, e.g. "We'll text you when it's ready." */
  hint?: string
  /** Validation message. Its presence flips the field into the error state. */
  error?: string
  required?: boolean
  optional?: boolean
  /** Hides the label visually while keeping it for screen readers. */
  hideLabel?: boolean
  className?: string
}

/**
 * Wires a label, hint and error message to a control.
 *
 * Everything accessible about our form fields is centralised here: ids are
 * generated, `aria-describedby` points at the hint and error, and `aria-invalid`
 * is set when there is an error. Controls call the render prop and spread what
 * they are given, so no field can be built with the wiring half-done.
 */
export function FormField({
  label,
  children,
  hint,
  error,
  required,
  optional,
  hideLabel = false,
  className,
}: FormFieldProps) {
  const reactId = useId()
  const id = `field-${reactId}`
  const hintId = `${id}-hint`
  const errorId = `${id}-error`

  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ')

  const classes = ['form-field', error ? 'form-field--invalid' : null, className]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={classes}>
      <FormLabel
        htmlFor={id}
        required={required ?? false}
        optional={optional ?? false}
        className={hideLabel ? 'form-field__label--hidden' : undefined}
      >
        {label}
      </FormLabel>

      {hint ? (
        <p id={hintId} className="form-field__hint">
          {hint}
        </p>
      ) : null}

      {children({
        id,
        'aria-describedby': describedBy.length > 0 ? describedBy : undefined,
        'aria-invalid': error ? true : undefined,
        required: required ?? undefined,
      })}

      {error ? (
        <p id={errorId} className="form-field__error">
          <span aria-hidden="true">⚠</span> {error}
        </p>
      ) : null}
    </div>
  )
}
