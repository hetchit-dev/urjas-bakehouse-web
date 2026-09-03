import { Link } from 'react-router-dom'

import { ProductImage } from '@/components/media'
import { formatMoney } from '@/lib/format/money'
import type { OrderItem } from '../types'

import './order-item-line.css'

interface OrderItemLineProps {
  item: OrderItem
  currency: string
}

/**
 * One purchased item.
 *
 * Everything shown is the snapshot stored on the order — the name, the price,
 * the chosen weight and flavour as they were when it was bought. Nothing is
 * re-read from the catalogue, so a later price rise or a renamed product cannot
 * alter what a receipt says.
 *
 * The product link is a convenience for reordering, so it is omitted when the
 * product no longer exists rather than rendering a link into a 404.
 */
export function OrderItemLine({ item, currency }: OrderItemLineProps) {
  const details: { label: string; value: string }[] = []
  if (item.variantLabel !== undefined) details.push({ label: 'Weight', value: item.variantLabel })
  if (item.flavourLabel !== undefined) details.push({ label: 'Flavour', value: item.flavourLabel })
  if (item.message !== undefined) details.push({ label: 'Message', value: `“${item.message}”` })

  return (
    <article className="order-item">
      <div className="order-item__media" aria-hidden="true">
        <ProductImage
          {...(item.imageFileId !== undefined ? { fileId: item.imageFileId } : {})}
          alt={item.productName}
          ratio="square"
          rounded="md"
          maxWidth={200}
          sizes="72px"
          placeholderLabel={false}
        />
      </div>

      <div className="order-item__body">
        <h3 className="order-item__name">
          {item.productSlug !== undefined ? (
            <Link to={`/product/${item.productSlug}`}>{item.productName}</Link>
          ) : (
            item.productName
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
          {formatMoney(item.unitPriceCents, currency)} × {item.quantity}
        </p>
      </div>

      <p className="order-item__total">{formatMoney(item.lineTotalCents, currency)}</p>
    </article>
  )
}
