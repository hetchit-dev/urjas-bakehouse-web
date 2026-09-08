import { PurchasedLine } from './PurchasedLine'
import { purchasedLineDetails } from './purchasedLineDetails'
import type { OrderItem } from '../types'

interface OrderItemLineProps {
  item: OrderItem
  currency: string
}

/**
 * One purchased item, from a stored order.
 *
 * Everything shown is the snapshot on the order — the name, the price, the
 * chosen weight and flavour as they were when it was bought. Nothing is re-read
 * from the catalogue, so a later price rise or a renamed product cannot alter
 * what a receipt says.
 *
 * The markup lives in `PurchasedLine`, which checkout renders too. A summary
 * and a receipt describing the same purchase differently is the kind of
 * discrepancy that generates phone calls.
 */
export function OrderItemLine({ item, currency }: OrderItemLineProps) {
  return (
    <PurchasedLine
      productName={item.productName}
      {...(item.productSlug !== undefined ? { productSlug: item.productSlug } : {})}
      {...(item.imageFileId !== undefined ? { imageFileId: item.imageFileId } : {})}
      details={purchasedLineDetails(item)}
      unitPriceCents={item.unitPriceCents}
      quantity={item.quantity}
      lineTotalCents={item.lineTotalCents}
      currency={currency}
    />
  )
}
