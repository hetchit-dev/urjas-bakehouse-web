import type { InputHTMLAttributes, ReactNode, Ref } from 'react'

import { FormField } from './FormField'

import './control.css'
import './input.css'

/*
 * `size` and `prefix` are dropped from the native attributes on purpose: the
 * design system uses `size` for its own scale, and the HTML `prefix` attribute
 * is an RDFa leftover no bakery form needs.
 */
type NativeInputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'id' | 'className' | 'required' | 'aria-invalid' | 'aria-describedby' | 'size' | 'prefix'
>

interface InputProps extends NativeInputProps {
  label: string
  hint?: string
  error?: string
  required?: boolean
  optional?: boolean
  hideLabel?: boolean
  size?: 'sm' | 'md' | 'lg'
  /** Decorative element inside the field's leading edge, e.g. a search icon. */
  iconStart?: ReactNode
  /** Static text on the trailing edge, e.g. a unit or currency. */
  iconEnd?: ReactNode
  className?: string
  ref?: Ref<HTMLInputElement>
}

/**
 * A labelled text input.
 *
 * The label is a required prop rather than an optional convenience: an
 * unlabelled input is the single most common accessibility failure in a
 * checkout form. Use `hideLabel` when the design calls for no visible label.
 */
export function Input({
  label,
  hint,
  error,
  required,
  optional,
  hideLabel,
  size = 'md',
  iconStart,
  iconEnd,
  type = 'text',
  className,
  ref,
  ...rest
}: InputProps) {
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
        <div className={['input-wrap', iconStart ? 'input-wrap--has-prefix' : null].filter(Boolean).join(' ')}>
          {iconStart ? (
            <span className="input-wrap__prefix" aria-hidden="true">
              {iconStart}
            </span>
          ) : null}

          <input
            {...rest}
            {...fieldProps}
            ref={ref}
            type={type}
            className={['control', `control--${size}`, 'input', className].filter(Boolean).join(' ')}
          />

          {iconEnd ? (
            <span className="input-wrap__suffix" aria-hidden="true">
              {iconEnd}
            </span>
          ) : null}
        </div>
      )}
    </FormField>
  )
}
