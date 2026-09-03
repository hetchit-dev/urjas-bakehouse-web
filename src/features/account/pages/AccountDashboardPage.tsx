import { Link } from 'react-router-dom'

import { buttonClassName } from '@/components/ui/buttonStyles'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { useMyOrders } from '@/features/orders/api/queries'
import { OrdersView } from '@/features/orders/components/OrdersView'
import { AccountPageHeader } from '../components/AccountPageHeader'

import '../components/account.css'

const RECENT_LIMIT = 3

/**
 * `/account` — the landing page for a signed-in customer.
 *
 * Deliberately thin: a greeting, the few most recent orders, and the way to
 * everything else. A dashboard that repeats the whole orders page is a page
 * that has to be maintained twice, so this reuses `OrderCard` and links onward
 * rather than building a second, smaller order list.
 *
 * It shares one cache entry with `/account/orders` only when the limits match,
 * which they do not — so this issues its own small query rather than slicing
 * the full list, and the full list is not fetched until the customer asks for
 * it.
 */
export function AccountDashboardPage() {
  const { user } = useAuth()
  const { data, error, isPending, isError, refetch } = useMyOrders(RECENT_LIMIT)

  const firstName = user?.name.trim().split(' ')[0]

  return (
    <>
      <AccountPageHeader
        title={firstName ? `Hello, ${firstName}` : 'Your account'}
        description="Your recent orders and the details we hold for you."
      />

      <section className="account-panel">
        <h2 className="account-panel__title">Recent orders</h2>

        <OrdersView
          orders={data}
          isPending={isPending}
          isError={isError}
          error={error}
          onRetry={() => void refetch()}
          skeletonCount={2}
          emptySize="sm"
          emptyTitle="Nothing ordered yet"
          emptyDescription="Once you've ordered something, you'll be able to follow it from here."
        />

        {!isPending && !isError && data.length > 0 ? (
          <div className="account-actions">
            <Link to="/account/orders" className={buttonClassName({ variant: 'ghost' })}>
              See all orders
            </Link>
          </div>
        ) : null}
      </section>

      <section className="account-panel">
        <h2 className="account-panel__title">Your details</h2>

        <dl className="account-facts">
          <div className="account-facts__row">
            <dt>Name</dt>
            <dd>{user?.name ?? '—'}</dd>
          </div>
          <div className="account-facts__row">
            <dt>Email</dt>
            <dd>{user?.email ?? '—'}</dd>
          </div>
        </dl>

        <div className="account-actions">
          <Link to="/account/profile" className={buttonClassName({ variant: 'secondary' })}>
            Edit profile
          </Link>
        </div>
      </section>
    </>
  )
}
