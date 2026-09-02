import type { Ref, TextareaHTMLAttributes } from 'react'

import { FormField } from './FormField'

import './control.css'
import './textarea.css'

type NativeTextareaProps = Omit<
  TextareaHTMLAttributes<HTMLTextAreaElement>,
  'id' | 'className' | 'required' | 'aria-invalid' | 'aria-describedby'
>

interface TextareaProps extends NativeTextareaProps {
  label: string
  hint?: string
  error?: string
  required?: boolean
  optional?: boolean
  hideLabel?: boolean
  /**
   * Shows a live "n / max" counter. Requires `maxLength` and a controlled
   * `value`. Built for the cake message field, which is capped at 100
   * characters.
   */
  showCount?: boolean
  className?: string
  ref?: Ref<HTMLTextAreaElement>
}

export function Textarea({
  label,
  hint,
  error,
  required,
  optional,
  hideLabel,
  showCount = false,
  rows = 4,
  maxLength,
  value,
  className,
  ref,
  ...rest
}: TextareaProps) {
  const currentLength = typeof value === 'string' ? value.length : 0
  const canCount = showCount && typeof maxLength === 'number'

  return (
    <FormField
      label={label}
      {...(hint !== undefined ? { hint } : {})}
      {...(error !== undefined ? { error } : {})}
      {...(required !== undefined ? { required } : {})}
      {...(optional !== undefined ? { optional } : {})}
      {...(hideLabel !== undefined ? { hideLabel } : {})}
    >
      {(fieldProps) => (
        <div className="textarea-wrap">
          <textarea
            {...rest}
            {...fieldProps}
            ref={ref}
            rows={rows}
            {...(maxLength !== undefined ? { maxLength } : {})}
            {...(value !== undefined ? { value } : {})}
            className={['control', 'control--md', 'textarea', className].filter(Boolean).join(' ')}
          />

          {canCount ? (
            /*
             * Polite so it does not interrupt typing, and only the count is
             * announced — not the whole field.
             */
            <p className="textarea-wrap__count" aria-live="polite">
              {currentLength} / {maxLength}
            </p>
          ) : null}
        </div>
      )}
    </FormField>
  )
}
