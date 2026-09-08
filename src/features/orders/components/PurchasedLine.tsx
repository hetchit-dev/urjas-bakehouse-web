import { Link } from 'react-router-dom'

import { ProductImage } from '@/components/media'
import { formatMoney } from '@/lib/format/money'

import type { PurchasedLineDetail } from './purchasedLineDetails'

import './order-item-line.css'

export interface PurchasedLineProps {
  productName: string
  /** Linked when the product still exists. Omitted rather than linking into a 404. */
  productSlug?: string
  imageFileId?: string
  details?: readonly PurchasedLineDetail[]
  unitPriceCents: number
  quantity: number
  lineTotalCents: number
  currency: string
}

/**
 * One line of something bought — on a receipt, or in a checkout summary.
 *
 * Presentational and primitive-only, on purpose. The same row has to render
 * from three different shapes: an `OrderItem` read from the database, a
 * `QuotedLine` priced by the server before the order exists, and a
 * `PlacedOrderLine` read back afterwards. Those differ in how they spell
 * "absent" and in what else they carry, and none of that is this component's
 * business.
 *
 * Keeping it primitive is what stops a second copy of this markup appearing in
 * checkout — where it would drift, and where a receipt and a summary showing
 * the same purchase differently is exactly the thing that makes people call.
 */
export function PurchasedLine({
  productName,
  productSlug,
  imageFileId,
  details = [],
  unitPriceCents,
  quantity,
  lineTotalCents,
  currency,
}: PurchasedLineProps) {
  return (
    <article className="order-item">
      <div className="order-item__media" aria-hidden="true">
        <ProductImage
          {...(imageFileId !== undefined ? { fileId: imageFileId } : {})}
          alt={productName}
          ratio="square"
          rounded="md"
          maxWidth={200}
          sizes="72px"
          placeholderLabel={false}
        />
      </div>

      <div className="order-item__body">
        <h3 className="order-item__name">
          {productSlug !== undefined ? (
            <Link to={`/product/${productSlug}`}>{productName}</Link>
          ) : (
            productName
          )}
        </h3>

        {details.length > 0 ? (
          <dl className="order-item__details">
            {details.map((detail) => (
              <div key={detail.label} className="order-item__detail">
                <dt>{detail.label}</dt>
                <dd>{detail.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}

        <p className="order-item__unit">
          {formatMoney(unitPriceCents, currency)} × {quantity}
        </p>
      </div>

      <p className="order-item__total">{formatMoney(lineTotalCents, currency)}</p>
    </article>
  )
}
