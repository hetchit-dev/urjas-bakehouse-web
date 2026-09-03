import { Link } from 'react-router-dom'

import { EmptyState } from '@/components/feedback/EmptyState'
import { ErrorState } from '@/components/feedback/ErrorState'
import { Card, Skeleton, SkeletonGroup } from '@/components/ui'
import { buttonClassName } from '@/components/ui/buttonStyles'
import type { OrderSummary } from '../types'

import { OrderCard } from './OrderCard'

import './orders-view.css'

interface OrdersViewProps {
  orders: readonly OrderSummary[] | undefined
  isPending: boolean
  isError: boolean
  error?: unknown
  onRetry?: () => void
  /** How many skeleton cards to show while loading. */
  skeletonCount?: number
  emptyTitle?: string
  emptyDescription?: string
  emptySize?: 'sm' | 'md'
}

/** Shaped like an OrderCard, so the list does not reflow when data arrives. */
function OrderCardSkeleton() {
  return (
    <Card padding="md">
      <Skeleton shape="text" width="45%" />
      <div className="orders-view__skeleton-facts">
        <Skeleton shape="text" lines={2} />
      </div>
    </Card>
  )
}

/**
 * An order list in whichever of its four states applies.
 *
 * Presentational on purpose — it takes the query's result rather than running
 * one — so every state can be rendered and asserted directly. A page that owns
 * both the fetch and the branching is a page whose empty and error states are
 * only ever seen by accident.
 *
 * The states are genuinely distinct, not decoration:
 *
 * - **Loading** — skeletons matching the card.
 * - **Error** — the request failed. Retry is the right offer, and the copy says
 *   the orders are safe, because "we couldn't load your orders" is otherwise
 *   easy to read as "your orders are gone".
 * - **Empty** — no orders. Today that is every customer, since nothing writes
 *   to the `orders` table yet; it stays true for every new customer afterwards.
 *   It is a fact about the account, not a placeholder for invented history.
 * - **Populated** — whatever was returned.
 */
export function OrdersView({
  orders,
  isPending,
  isError,
  error,
  onRetry,
  skeletonCount = 3,
  emptyTitle = 'No orders yet',
  emptyDescription = "When you order something, it'll show up here with its pickup details and progress.",
  emptySize = 'md',
}: OrdersViewProps) {
  if (isPending) {
    return (
      <SkeletonGroup label="Loading your orders" className="account-list">
        {Array.from({ length: skeletonCount }, (_, index) => (
          <OrderCardSkeleton key={index} />
        ))}
      </SkeletonGroup>
    )
  }

  if (isError) {
    return (
      <ErrorState
        bare
        size="sm"
        error={error}
        title="We couldn't load your orders"
        description="Your orders are safe — this page just couldn't reach them. Please try again."
        {...(onRetry ? { onRetry } : {})}
        showHomeLink={false}
      />
    )
  }

  if (orders === undefined || orders.length === 0) {
    return (
      <EmptyState
        bordered
        size={emptySize}
        title={emptyTitle}
        description={emptyDescription}
        action={
          <Link
            to="/shop"
            className={buttonClassName({ variant: 'primary', size: emptySize === 'sm' ? 'sm' : 'md' })}
          >
            Browse the shop
          </Link>
        }
      />
    )
  }

  return (
    <ul className="account-list" role="list">
      {orders.map((order) => (
        <li key={order.id}>
          <OrderCard order={order} />
        </li>
      ))}
    </ul>
  )
}
