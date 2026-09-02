import type { ReactNode, Ref, SelectHTMLAttributes } from 'react'

import { FormField } from './FormField'

import './control.css'
import './select.css'

/* `size` is dropped so the design system's size scale can use that name. */
type NativeSelectProps = Omit<
  SelectHTMLAttributes<HTMLSelectElement>,
  'id' | 'className' | 'required' | 'aria-invalid' | 'aria-describedby' | 'size'
>

interface SelectProps extends NativeSelectProps {
  label: string
  /** `<option>` and `<optgroup>` elements. */
  children: ReactNode
  hint?: string
  error?: string
  required?: boolean
  optional?: boolean
  hideLabel?: boolean
  size?: 'sm' | 'md' | 'lg'
  /** Adds a disabled first option, shown when the value is empty. */
  placeholder?: string
  className?: string
  ref?: Ref<HTMLSelectElement>
}

/**
 * A labelled native select.
 *
 * Native on purpose: it gets the platform's own picker on mobile, full keyboard
 * support, and correct screen reader behaviour for free. A custom listbox is
 * only worth building where the design genuinely needs rich option content.
 */
export function Select({
  label,
  children,
  hint,
  error,
  required,
  optional,
  hideLabel,
  size = 'md',
  placeholder,
  defaultValue,
  className,
  ref,
  ...rest
}: SelectProps) {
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
        <div className="select-wrap">
          <select
            {...rest}
            {...fieldProps}
            ref={ref}
            {...(defaultValue !== undefined
              ? { defaultValue }
              : placeholder !== undefined && rest.value === undefined
                ? { defaultValue: '' }
                : {})}
            className={['control', `control--${size}`, 'select', className]
              .filter(Boolean)
              .join(' ')}
          >
            {placeholder ? (
              <option value="" disabled>
                {placeholder}
              </option>
            ) : null}
            {children}
          </select>

          <span className="select-wrap__chevron" aria-hidden="true">
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="m5 7.5 5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </div>
      )}
    </FormField>
  )
}
