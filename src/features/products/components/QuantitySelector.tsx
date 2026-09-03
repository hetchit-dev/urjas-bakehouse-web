import { useId } from 'react'

import './quantity-selector.css'

interface QuantitySelectorProps {
  value: number
  onChange: (quantity: number) => void
  min?: number
  /** Upper bound, normally remaining stock. Omit when inventory is untracked. */
  max?: number | undefined
  disabled?: boolean
  /** Visible label. Hidden visually but always present for assistive tech. */
  label?: string
  className?: string
}

function clamp(value: number, min: number, max: number | undefined): number {
  if (Number.isNaN(value)) return min
  if (value < min) return min
  if (max !== undefined && value > max) return max
  return value
}

/**
 * How many of a product to add.
 *
 * A real `<input type="number">` between two buttons, rather than three
 * buttons: someone ordering twelve brownies should be able to type "12" instead
 * of pressing plus eleven times, and the input keeps the numeric keypad on a
 * phone.
 *
 * Every value that arrives — typed, pasted, or from a stepper — is clamped to
 * the allowed range, so the component cannot emit a quantity the caller has to
 * defend against. The buttons disable at the bounds rather than silently doing
 * nothing, which is the difference between "you can't" and "it's broken".
 */
export function QuantitySelector({
  value,
  onChange,
  min = 1,
  max,
  disabled = false,
  label = 'Quantity',
  className,
}: QuantitySelectorProps) {
  const id = useId()

  const atMin = value <= min
  const atMax = max !== undefined && value >= max

  return (
    <div className={['quantity', className].filter(Boolean).join(' ')}>
      <label htmlFor={id} className="quantity__label">
        {label}
      </label>

      <div className="quantity__control">
        <button
          type="button"
          className="quantity__step"
          onClick={() => {
            onChange(clamp(value - 1, min, max))
          }}
          disabled={disabled || atMin}
          aria-label="Decrease quantity"
        >
          <span aria-hidden="true">−</span>
        </button>

        <input
          id={id}
          type="number"
          className="quantity__input"
          value={value}
          min={min}
          {...(max !== undefined ? { max } : {})}
          step={1}
          inputMode="numeric"
          disabled={disabled}
          onChange={(event) => {
            onChange(clamp(Number.parseInt(event.target.value, 10), min, max))
          }}
        />

        <button
          type="button"
          className="quantity__step"
          onClick={() => {
            onChange(clamp(value + 1, min, max))
          }}
          disabled={disabled || atMax}
          aria-label="Increase quantity"
        >
          <span aria-hidden="true">+</span>
        </button>
      </div>
    </div>
  )
}
