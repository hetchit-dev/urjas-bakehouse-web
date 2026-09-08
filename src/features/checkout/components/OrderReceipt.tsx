import { OrderTotals } from '@/features/orders/components/OrderTotals'
import { PurchasedLine } from '@/features/orders/components/PurchasedLine'
import { purchasedLineDetails } from '@/features/orders/components/purchasedLineDetails'
import { formatDateTime } from '@/lib/format/date'

import type { PlacedOrderView } from '../types'

import './checkout.css'

/**
 * What was ordered, and what to do with it.
 *
 * Rendered from an order read back from the server, never from anything the
 * browser was holding before it went to Stripe. Every line is the snapshot
 * stored at purchase, so this says the same thing today and in six months.
 */
export function OrderReceipt({ order }: { order: PlacedOrderView }) {
  const rows: { term: string; value: string }[] = [
    { term: 'Collect', value: formatDateTime(order.pickup.date) },
  ]

  if (order.pickup.window !== null) rows.push({ term: 'Window', value: order.pickup.window })
  if (order.pickup.location !== null) rows.push({ term: 'From', value: order.pickup.location })
  rows.push({
    term: 'Contact',
    value: [order.customer.email, order.customer.phone].filter(Boolean).join(' · '),
  })

  return (
    <div className="order-receipt">
      <section className="order-receipt__panel">
        <h2 className="order-receipt__heading">Collection</h2>

        <dl className="order-receipt__facts">
          {rows.map((row) => (
            <div key={row.term} className="order-receipt__fact">
              <dt>{row.term}</dt>
              <dd>{row.value}</dd>
            </div>
          ))}
        </dl>

        {order.note !== null ? (
          <>
            <h3 className="order-receipt__subheading">Your note</h3>
            <p className="order-receipt__note">{order.note}</p>
          </>
        ) : null}
      </section>

      <section className="order-receipt__panel">
        <h2 className="order-receipt__heading">Your order</h2>

        <div className="order-receipt__lines">
          {order.lines.map((line) => (
            <PurchasedLine
              key={line.lineNumber}
              productName={line.productName}
              {...(line.productSlug !== null ? { productSlug: line.productSlug } : {})}
              {...(line.imageFileId !== null ? { imageFileId: line.imageFileId } : {})}
              details={purchasedLineDetails(line)}
              unitPriceCents={line.unitPriceCents}
              quantity={line.quantity}
              lineTotalCents={line.lineTotalCents}
              currency={order.totals.currency}
            />
          ))}
        </div>

        <OrderTotals totals={order.totals} />
      </section>
    </div>
  )
}
