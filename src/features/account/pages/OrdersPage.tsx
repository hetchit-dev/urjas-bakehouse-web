import { useMyOrders } from '@/features/orders/api/queries'
import { OrdersView } from '@/features/orders/components/OrdersView'
import { AccountPageHeader } from '../components/AccountPageHeader'

import '../components/account.css'

/**
 * `/account/orders`.
 *
 * The four states live in `OrdersView`, which the dashboard also renders — so
 * there is one implementation of "you have no orders" rather than two that
 * drift.
 */
export function OrdersPage() {
  const { data, error, isPending, isError, refetch } = useMyOrders()

  return (
    <>
      <AccountPageHeader
        title="My orders"
        description="Everything you've ordered, with where it has got to."
      />

      <OrdersView
        orders={data}
        isPending={isPending}
        isError={isError}
        error={error}
        onRetry={() => void refetch()}
      />
    </>
  )
}
