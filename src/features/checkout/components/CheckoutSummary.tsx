import { Divider } from '@/components/ui'
import { OrderTotals } from '@/features/orders/components/OrderTotals'
import { PurchasedLine } from '@/features/orders/components/PurchasedLine'
import { purchasedLineDetails } from '@/features/orders/components/purchasedLineDetails'

import type { CheckoutTotals, QuotedLine } from '../types'

import './checkout.css'

interface CheckoutSummaryProps {
  lines: readonly QuotedLine[]
  totals: CheckoutTotals
}

/**
 * What is being bought, priced by the server.
 *
 * Every figure here came back from `/checkout/quote`, not from the basket. The
 * basket's own prices live in `localStorage` and are for display while
 * browsing; the moment a customer is looking at a number they are about to
 * agree to, it has to be the number the server will charge — including the
 * names, which are read from the catalogue for the same reason.
 *
 * "To pay" rather than "Total": the amount is settled, and calling it a total
 * beside a basket that says "subtotal" makes the relationship obvious.
 */
export function CheckoutSummary({ lines, totals }: CheckoutSummaryProps) {
  return (
    <div className="checkout-summary">
      <h2 className="checkout-summary__title">Your order</h2>

      <div className="checkout-summary__lines">
        {lines.map((line) => (
          <PurchasedLine
            key={line.lineId}
            productName={line.productName}
            {...(line.productSlug !== undefined ? { productSlug: line.productSlug } : {})}
            {...(line.imageFileId !== undefined ? { imageFileId: line.imageFileId } : {})}
            details={purchasedLineDetails(line)}
            unitPriceCents={line.unitPriceCents}
            quantity={line.quantity}
            lineTotalCents={line.lineTotalCents}
            currency={totals.currency}
          />
        ))}
      </div>

      <Divider />

      <OrderTotals totals={totals} flush totalLabel="To pay" />
    </div>
  )
}
