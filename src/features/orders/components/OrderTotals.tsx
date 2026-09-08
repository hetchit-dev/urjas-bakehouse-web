import { formatMoney } from '@/lib/format/money'

import './order-totals.css'

export interface OrderTotalsValues {
  subtotalCents: number
  pickupFeeCents: number
  taxCents: number
  discountCents: number
  totalCents: number
  currency: string
}

interface OrderTotalsProps {
  totals: OrderTotalsValues
  /** Removes the top margin, for a summary that already sits under a divider. */
  flush?: boolean
  /** Overrides the last row's wording — "Total" on a receipt, "To pay" before one. */
  totalLabel?: string
}

/**
 * How an amount breaks down.
 *
 * Rows worth nothing are not rendered. A "Tax $0.00" line on a bakery receipt
 * invites the question of why it is there; showing only what was actually
 * charged is both shorter and more honest. The subtotal and the total always
 * appear, including when they are zero, because their absence would read as a
 * missing figure rather than an empty one.
 *
 * Shared by the account's order detail, the checkout summary and the
 * confirmation page, so all three add up the same purchase the same way.
 */
export function OrderTotals({ totals, flush = false, totalLabel = 'Total' }: OrderTotalsProps) {
  const rows: { label: string; cents: number }[] = [
    { label: 'Subtotal', cents: totals.subtotalCents },
  ]

  if (totals.pickupFeeCents > 0) rows.push({ label: 'Pickup fee', cents: totals.pickupFeeCents })
  if (totals.taxCents > 0) rows.push({ label: 'Tax', cents: totals.taxCents })
  if (totals.discountCents > 0) rows.push({ label: 'Discount', cents: -totals.discountCents })

  return (
    <dl className={['order-totals', flush ? 'order-totals--flush' : null].filter(Boolean).join(' ')}>
      {rows.map((row) => (
        <div key={row.label} className="order-totals__row">
          <dt>{row.label}</dt>
          <dd>{formatMoney(row.cents, totals.currency)}</dd>
        </div>
      ))}

      <div className="order-totals__row order-totals__row--total">
        <dt>{totalLabel}</dt>
        <dd>{formatMoney(totals.totalCents, totals.currency)}</dd>
      </div>
    </dl>
  )
}
