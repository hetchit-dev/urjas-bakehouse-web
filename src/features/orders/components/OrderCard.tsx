import { Link } from 'react-router-dom'

import { Card } from '@/components/ui'
import { formatDateShort } from '@/lib/format/date'
import { formatMoney } from '@/lib/format/money'
import type { OrderSummary } from '../types'

import { OrderStatusBadge } from './OrderStatusBadge'

import './order-card.css'

interface OrderCardProps {
  order: OrderSummary
}

/**
 * One order in the list.
 *
 * The order number is the link, rather than the whole card being clickable:
 * unlike a product card there is only one action here, and a stretched link
 * over a card that shows a total invites accidental taps while scrolling
 * history on a phone.
 */
export function OrderCard({ order }: OrderCardProps) {
  return (
    <Card as="article" padding="md" className="order-card">
      <div className="order-card__head">
        <h3 className="order-card__number">
          <Link to={`/account/orders/${order.id}`}>Order {order.orderNumber}</Link>
        </h3>
        <OrderStatusBadge status={order.status} size="sm" />
      </div>

      <dl className="order-card__facts">
        <div className="order-card__fact">
          <dt>Placed</dt>
          <dd>{formatDateShort(order.placedAt)}</dd>
        </div>
        <div className="order-card__fact">
          <dt>Pickup</dt>
          <dd>
            {formatDateShort(order.pickupDate)}
            {order.pickupWindow !== undefined ? `, ${order.pickupWindow}` : ''}
          </dd>
        </div>
        <div className="order-card__fact">
          <dt>Items</dt>
          <dd>{order.itemCount}</dd>
        </div>
        <div className="order-card__fact">
          <dt>Total</dt>
          <dd className="order-card__total">{formatMoney(order.totalCents, order.currency)}</dd>
        </div>
      </dl>
    </Card>
  )
}
