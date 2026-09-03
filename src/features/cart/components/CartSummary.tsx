import { Link } from 'react-router-dom'

import { NoShippingIcon } from '@/components/icons'
import { buttonClassName } from '@/components/ui/buttonStyles'
import { formatMoney } from '@/lib/format/money'
import { env } from '@/lib/env'

import './cart-summary.css'

interface CartSummaryProps {
  subtotalCents: number
  currency?: string
  itemCount: number
  /** Called when "Continue Shopping" is pressed, e.g. to close the drawer. */
  onContinue?: () => void
  /** Drawer layout: stacked and tighter. */
  compact?: boolean
}

/**
 * The cart's totals and the two ways out of it.
 *
 * ## Only a subtotal
 *
 * Not "Total". Nothing else has been decided yet — there are no taxes
 * configured, no fees, and pickup means no shipping to price. Showing a "Total"
 * that later grows at checkout is how a customer learns not to believe the
 * number.
 *
 * ## The subtotal is not a quote
 *
 * It is arithmetic over prices held in localStorage, which the customer
 * controls. Checkout re-prices every line server-side from the catalogue and
 * computes the order total there; this figure never becomes an amount charged.
 * See the note on `CartLine`.
 */
export function CartSummary({
  subtotalCents,
  currency = env.currency,
  itemCount,
  onContinue,
  compact = false,
}: CartSummaryProps) {
  return (
    <div className={['cart-summary', compact ? 'cart-summary--compact' : null].filter(Boolean).join(' ')}>
      <h2 className="cart-summary__title">Order summary</h2>

      <dl className="cart-summary__rows">
        <div className="cart-summary__row">
          <dt>Subtotal{itemCount > 0 ? ` (${String(itemCount)} item${itemCount === 1 ? '' : 's'})` : ''}</dt>
          <dd>{formatMoney(subtotalCents, currency)}</dd>
        </div>
      </dl>

      <p className="cart-summary__note">
        <NoShippingIcon className="cart-summary__note-icon" />
        <span>
          <strong>Pickup only</strong> — shipping is currently unavailable.
        </span>
      </p>

      <div className="cart-summary__actions">
        <Link
          to="/checkout"
          className={buttonClassName({ variant: 'primary', size: 'lg', fullWidth: true })}
        >
          Proceed to Checkout
        </Link>

        <Link
          to="/shop"
          className={buttonClassName({ variant: 'ghost', fullWidth: true })}
          {...(onContinue ? { onClick: onContinue } : {})}
        >
          Continue Shopping
        </Link>
      </div>
    </div>
  )
}
