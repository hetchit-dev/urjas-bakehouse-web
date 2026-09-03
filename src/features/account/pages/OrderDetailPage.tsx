import { Link, useParams } from 'react-router-dom'

import { EmptyState } from '@/components/feedback/EmptyState'
import { ErrorState } from '@/components/feedback/ErrorState'
import { Skeleton, SkeletonGroup } from '@/components/ui'
import { buttonClassName } from '@/components/ui/buttonStyles'
import { NoShippingIcon } from '@/components/icons'
import { useOrder } from '@/features/orders/api/queries'
import { OrderItemLine } from '@/features/orders/components/OrderItemLine'
import { OrderProgress } from '@/features/orders/components/OrderProgress'
import { OrderStatusBadge } from '@/features/orders/components/OrderStatusBadge'
import {
  ORDER_STATUS_DESCRIPTIONS,
  PAYMENT_STATUS_LABELS,
} from '@/features/orders/types'
import type { Order } from '@/features/orders/types'
import { formatDateTime } from '@/lib/format/date'
import { formatMoney } from '@/lib/format/money'
import { AccountPageHeader } from '../components/AccountPageHeader'

import '../components/account.css'
import './order-detail.css'

/** A totals row. Rendered only when it carries a value worth showing. */
function TotalRow({
  label,
  cents,
  currency,
  emphasis = false,
  hideWhenZero = true,
}: {
  label: string
  cents: number
  currency: string
  emphasis?: boolean
  hideWhenZero?: boolean
}) {
  if (hideWhenZero && cents === 0) return null

  return (
    <div className={emphasis ? 'order-totals__row order-totals__row--total' : 'order-totals__row'}>
      <dt>{label}</dt>
      <dd>{formatMoney(cents, currency)}</dd>
    </div>
  )
}

function OrderDetail({ order }: { order: Order }) {
  return (
    <>
      <AccountPageHeader
        title={`Order ${order.orderNumber}`}
        description={ORDER_STATUS_DESCRIPTIONS[order.status]}
        action={<OrderStatusBadge status={order.status} />}
      />

      <div className="account-grid account-grid--two">
        <section className="account-panel">
          <h2 className="account-panel__title">Progress</h2>
          <OrderProgress status={order.status} />
        </section>

        <section className="account-panel">
          <h2 className="account-panel__title">Pickup</h2>

          <p className="order-detail__pickup-note">
            <NoShippingIcon className="order-detail__pickup-icon" />
            <span>
              <strong>Pickup only.</strong> Shipping is currently unavailable.
            </span>
          </p>

          <dl className="account-facts">
            <div className="account-facts__row">
              <dt>When</dt>
              <dd>
                {formatDateTime(order.pickupDate)}
                {order.pickupWindow !== undefined ? ` · ${order.pickupWindow}` : ''}
              </dd>
            </div>
            {order.pickupLocation !== undefined ? (
              <div className="account-facts__row">
                <dt>Where</dt>
                <dd>{order.pickupLocation}</dd>
              </div>
            ) : null}
            <div className="account-facts__row">
              <dt>Collected by</dt>
              <dd>
                {order.firstName}
                {order.lastName !== undefined ? ` ${order.lastName}` : ''} · {order.phone}
              </dd>
            </div>
          </dl>
        </section>
      </div>

      <section className="account-panel">
        <h2 className="account-panel__title">
          {order.items.length === 1 ? '1 item' : `${String(order.items.length)} items`}
        </h2>

        {/*
          An order with no item rows is a data fault, not a normal state, so it
          says so plainly rather than rendering an empty box that looks like a
          rendering bug.
        */}
        {order.items.length === 0 ? (
          <p className="order-detail__missing">
            We couldn&rsquo;t load the items on this order. Please get in touch and we&rsquo;ll
            sort it out.
          </p>
        ) : (
          order.items.map((item) => (
            <OrderItemLine key={item.id} item={item} currency={order.currency} />
          ))
        )}

        <dl className="order-totals">
          <TotalRow
            label="Subtotal"
            cents={order.subtotalCents}
            currency={order.currency}
            hideWhenZero={false}
          />
          <TotalRow label="Pickup fee" cents={order.pickupFeeCents} currency={order.currency} />
          <TotalRow label="Tax" cents={order.taxCents} currency={order.currency} />
          <TotalRow label="Discount" cents={order.discountCents} currency={order.currency} />
          <TotalRow
            label="Total"
            cents={order.totalCents}
            currency={order.currency}
            emphasis
            hideWhenZero={false}
          />
        </dl>

        <p className="order-detail__payment">
          Payment: {PAYMENT_STATUS_LABELS[order.paymentStatus]}
        </p>
      </section>

      {order.customerNote !== undefined ? (
        <section className="account-panel">
          <h2 className="account-panel__title">Your note</h2>
          <p className="order-detail__note">{order.customerNote}</p>
        </section>
      ) : null}

      <div className="account-actions">
        <Link to="/account/orders" className={buttonClassName({ variant: 'ghost' })}>
          Back to my orders
        </Link>
      </div>
    </>
  )
}

/**
 * `/account/orders/:orderId`.
 *
 * "No such order" and "not your order" are deliberately the same answer.
 * Appwrite's row permissions make them indistinguishable from outside anyway,
 * and distinguishing them would turn the URL into a way to discover which order
 * ids exist.
 */
export function OrderDetailPage() {
  const { orderId } = useParams()
  const { data, error, isPending, isError, refetch } = useOrder(orderId)

  if (isPending) {
    return (
      <SkeletonGroup label="Loading your order">
        <Skeleton shape="text" width="40%" />
        <div style={{ marginTop: 'var(--space-5)' }}>
          <Skeleton shape="rect" radius="card" height="10rem" />
        </div>
      </SkeletonGroup>
    )
  }

  if (isError) {
    return (
      <ErrorState
        bare
        size="sm"
        error={error}
        title="We couldn't load this order"
        description="The order is safe — this page just couldn't reach it. Please try again."
        onRetry={() => void refetch()}
        showHomeLink={false}
      />
    )
  }

  if (data === null) {
    return (
      <EmptyState
        bordered
        title="We couldn't find that order"
        description="The link may be out of date, or the order may belong to a different account."
        action={
          <Link to="/account/orders" className={buttonClassName({ variant: 'primary' })}>
            Back to my orders
          </Link>
        }
      />
    )
  }

  return <OrderDetail order={data} />
}
