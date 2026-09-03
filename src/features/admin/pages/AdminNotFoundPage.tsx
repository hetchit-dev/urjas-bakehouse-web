import { Link, useLocation } from 'react-router-dom'

import { EmptyState } from '@/components/feedback/EmptyState'
import { buttonClassName } from '@/components/ui/buttonStyles'

import { AdminPageHeader } from '../components/AdminPageHeader'

/**
 * An unknown path under `/admin`.
 *
 * It stays *inside* the admin shell rather than falling through to the
 * storefront's 404. Somebody who mistypes an admin URL should keep the
 * navigation they were using — dropping them onto a cream marketing page with
 * a "Browse the shop" button reads as though the panel itself had gone.
 */
export function AdminNotFoundPage() {
  const { pathname } = useLocation()

  return (
    <>
      <AdminPageHeader title="Page not found" />

      <EmptyState
        bordered
        title="There is no admin page at that address"
        description={`Nothing is routed to ${pathname}. It may have been a typo, or a screen that has not been built yet — the sidebar lists everything that exists.`}
        action={
          <Link to="/admin" className={buttonClassName({ variant: 'primary' })}>
            Back to the dashboard
          </Link>
        }
      />
    </>
  )
}
