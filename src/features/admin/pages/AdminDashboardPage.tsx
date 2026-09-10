import { Link } from 'react-router-dom'

import { DataTable, StatusBadge } from '@/components/ui'
import type { DataTableColumn, StatusIntent } from '@/components/ui'
import { appwriteConfig, isAppwriteConfigured } from '@/lib/appwrite'
import { catalogSource } from '@/lib/catalogSource'
import { env } from '@/lib/env'
import { formatMoney } from '@/lib/format/money'
import { formatDateShort } from '@/lib/format/date'
import { ORDER_STATUS_LABELS } from '@/features/orders/types'
import type { OrderSummary } from '@/features/orders/types'

import { AdminPageHeader } from '../components/AdminPageHeader'
import { MetricCard } from '../components/MetricCard'

import './admin-dashboard.css'

/**
 * The dashboard.
 *
 * ## No invented numbers
 *
 * Every figure here is blank, and every blank names its reason. Nothing writes
 * to the `orders` table yet — order creation is the `create-order` Appwrite
 * Function, a later phase — so there is no revenue to total and no queue to
 * count.
 *
 * The temptation with a dashboard is to fill it with plausible sample data so
 * the layout can be reviewed. That would be the single most dangerous thing on
 * this screen: a dashboard is read at a glance and acted on, and a plausible
 * number is indistinguishable from a real one. An em dash beside "no orders
 * exist yet" cannot be misread.
 *
 * ## The setup panel is real
 *
 * Unlike the metrics, the readiness checks below are computed from the actual
 * environment this build is running against — whether Appwrite is configured,
 * which catalogue is being served, whether the order Function has an id, and
 * whether payments are switched on. They are the questions somebody opening
 * this panel for the first time will have, and they can be answered honestly
 * today.
 */

interface ReadinessCheck {
  label: string
  status: { label: string; intent: StatusIntent }
  detail: string
}

function buildReadiness(): readonly ReadinessCheck[] {
  const appwriteReady = isAppwriteConfigured()
  const orderFunctionId = appwriteConfig.functions.createOrder

  return [
    {
      label: 'Appwrite connection',
      status: appwriteReady
        ? { label: 'Connected', intent: 'success' }
        : { label: 'Not configured', intent: 'critical' },
      detail: appwriteReady
        ? `Project ${appwriteConfig.projectId}, database ${appwriteConfig.databaseId}.`
        : 'VITE_APPWRITE_ENDPOINT and VITE_APPWRITE_PROJECT_ID are not set in this environment.',
    },
    {
      label: 'Catalogue source',
      status:
        catalogSource === 'appwrite'
          ? { label: 'Live', intent: 'success' }
          : { label: 'Development data', intent: 'warning' },
      detail:
        catalogSource === 'appwrite'
          ? 'The storefront is reading products from Appwrite.'
          : 'The storefront is showing invented fixtures. Unset VITE_CATALOG_SOURCE to use the live catalogue.',
    },
    {
      label: 'Order creation',
      status:
        orderFunctionId.length > 0
          ? { label: 'Configured', intent: 'success' }
          : { label: 'Not built', intent: 'progress' },
      detail:
        orderFunctionId.length > 0
          ? `Function ${orderFunctionId} will create orders and re-price every line server-side.`
          : 'No customer can place an order yet. The create-order Function is what will write to the orders table — and what will revalidate prices, which the cart must never be trusted for.',
    },
    {
      label: 'Payments',
      status: env.paymentsEnabled
        ? { label: 'Enabled', intent: 'success' }
        : { label: 'Off', intent: 'neutral' },
      detail: env.paymentsEnabled
        ? 'This build expects card payment. Whether it actually works is decided by the create-order Function: it offers Stripe only when its own STRIPE_SECRET_KEY and SITE_URL are set, so a browser flag can never switch payment on by itself.'
        : 'This build expects pay-at-pickup only. The create-order Function still has the final say — if its Stripe variables are set, checkout will offer card payment regardless of this flag.',
    },
    {
      label: 'Admin editing',
      status: { label: 'Not built', intent: 'progress' },
      detail:
        'This panel can navigate but not yet read or write records. Every section below is a shell.',
    },
  ]
}

/*
 * The columns the order queue will show, written against the real `OrderSummary`
 * type rather than a shape invented for a mockup. The table renders its empty
 * state today; when the admin order query lands, the rows arrive and nothing
 * here changes.
 */
const RECENT_ORDER_COLUMNS: readonly DataTableColumn<OrderSummary>[] = [
  {
    key: 'orderNumber',
    header: 'Order',
    render: (order) => <span className="admin-dashboard__order-number">{order.orderNumber}</span>,
  },
  {
    key: 'placedAt',
    header: 'Placed',
    priority: 'secondary',
    render: (order) => formatDateShort(order.placedAt),
  },
  {
    key: 'pickupDate',
    header: 'Pickup',
    priority: 'secondary',
    render: (order) => formatDateShort(order.pickupDate),
  },
  {
    key: 'status',
    header: 'Status',
    render: (order) => <StatusBadge size="sm">{ORDER_STATUS_LABELS[order.status]}</StatusBadge>,
  },
  {
    key: 'total',
    header: 'Total',
    align: 'end',
    render: (order) => formatMoney(order.totalCents, order.currency),
  },
]

/** No admin order query exists yet, so the table has nothing to show. */
const NO_ORDERS: readonly OrderSummary[] = []

export function AdminDashboardPage() {
  const readiness = buildReadiness()

  return (
    <>
      <AdminPageHeader
        title="Dashboard"
        description="Where the bakehouse stands today. Figures appear here once orders can be placed."
      />

      <section aria-labelledby="today-heading" className="admin-dashboard__section">
        <h2 id="today-heading" className="admin-dashboard__heading">
          Today
        </h2>

        <div className="admin-dashboard__metrics">
          <MetricCard
            label="Orders today"
            note="No orders exist yet — nothing can write to the orders table."
            badge={{ label: 'Waiting on orders', intent: 'progress' }}
          />
          <MetricCard
            label="Awaiting pickup"
            note="The pickup queue fills once customers can check out."
            badge={{ label: 'Waiting on orders', intent: 'progress' }}
          />
          <MetricCard
            label="Revenue today"
            note="Totals are computed server-side at checkout, which is not built."
            badge={{ label: 'Waiting on orders', intent: 'progress' }}
          />
          <MetricCard
            label="Low stock"
            note="Stock tracking arrives with the inventory screen."
            badge={{ label: 'Not built', intent: 'neutral' }}
          />
        </div>
      </section>

      <section aria-labelledby="setup-heading" className="admin-dashboard__section">
        <h2 id="setup-heading" className="admin-dashboard__heading">
          Setup
        </h2>
        <p className="admin-dashboard__lede">
          Read from this build&rsquo;s actual configuration, not from a checklist someone
          remembered to tick.
        </p>

        <ul className="admin-dashboard__checks" role="list">
          {readiness.map((check) => (
            <li key={check.label} className="admin-dashboard__check">
              <div className="admin-dashboard__check-top">
                <span className="admin-dashboard__check-label">{check.label}</span>
                <StatusBadge intent={check.status.intent} size="sm">
                  {check.status.label}
                </StatusBadge>
              </div>
              <p className="admin-dashboard__check-detail">{check.detail}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="recent-heading" className="admin-dashboard__section">
        <div className="admin-dashboard__section-head">
          <h2 id="recent-heading" className="admin-dashboard__heading">
            Recent orders
          </h2>
          <Link to="/admin/orders" className="admin-dashboard__more">
            All orders
          </Link>
        </div>

        <DataTable
          caption="Recent orders"
          columns={RECENT_ORDER_COLUMNS}
          rows={NO_ORDERS}
          getRowId={(order) => order.id}
          emptyTitle="No orders yet"
          emptyDescription="Orders will appear here as soon as customers can place them. Nothing is hidden — the table is genuinely empty."
        />
      </section>
    </>
  )
}
