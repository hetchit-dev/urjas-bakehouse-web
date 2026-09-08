import { useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

import { Container } from '@/components/layout/Container'
import { ErrorState } from '@/components/feedback/ErrorState'
import { buttonClassName } from '@/components/ui/buttonStyles'

import { useOrderView } from '../api/queries'
import { isFinished, isSettled, orderPath, readOrderParams } from '../orderParams'

import '../components/checkout.css'

/** Long enough for a card to settle; short enough not to look stuck. */
const GIVE_UP_AFTER_MS = 90_000

/**
 * `/checkout/processing` — where Stripe sends the customer back to.
 *
 * ## This page is the reason the redirect is safe
 *
 * Arriving here means a browser followed a URL. It does **not** mean anybody
 * paid: the address can be typed, shared, bookmarked and revisited next week,
 * and a customer who abandoned payment reaches it just as easily as one who
 * completed it. So this page asserts nothing. It reads the order back from the
 * server and waits for the state Stripe's *webhook* puts it in.
 *
 * The wait is real, and normal — the webhook is a separate delivery from the
 * redirect, and the two race. Usually it has already landed and this screen is
 * gone within a second.
 *
 * ## When the wait runs out
 *
 * It stops asking after a minute and a half and hands over to the confirmation
 * page, which reports whatever the order actually says — most often that the
 * payment is still settling. What it does not do is guess. Showing "paid" because the customer
 * arrived at the success URL is exactly the failure this whole design exists to
 * avoid, and it would have somebody turn up for a cake nobody is baking.
 */
export function PaymentProcessingPage() {
  const { search } = useLocation()
  const navigate = useNavigate()
  const { orderNumber, token } = readOrderParams(search)

  const order = useOrderView(orderNumber, token, { poll: true })
  const data = order.data

  useEffect(() => {
    if (data === undefined || orderNumber === null) return

    if (isSettled(data)) {
      void navigate(orderPath('/checkout/confirmation', orderNumber, token), { replace: true })
      return
    }

    if (isFinished(data) || data.paymentStatus === 'failed') {
      void navigate(orderPath('/checkout/payment-failed', orderNumber, token), { replace: true })
    }
  }, [data, navigate, orderNumber, token])

  /*
   * Polling is bounded by the query hook, which stops as soon as the answer is
   * final. This is the other end: a payment that never resolves must not leave
   * a tab refetching all afternoon.
   */
  useEffect(() => {
    if (data === undefined || isSettled(data)) return

    const timer = setTimeout(() => {
      if (orderNumber !== null) {
        void navigate(orderPath('/checkout/confirmation', orderNumber, token), { replace: true })
      }
    }, GIVE_UP_AFTER_MS)

    return () => {
      clearTimeout(timer)
    }
  }, [data, navigate, orderNumber, token])

  if (orderNumber === null) {
    return (
      <Container>
        <div className="checkout-status">
          <ErrorState
            title="We don’t know which order this is"
            description="The link is missing its order reference. If you have an account, the order will be under My orders."
            showHomeLink
            bare
          />
        </div>
      </Container>
    )
  }

  if (order.isError) {
    return (
      <Container>
        <div className="checkout-status">
          <ErrorState
            error={order.error}
            title="We couldn’t check your order just now"
            description="If your payment went through, it is safe — this is only our page failing to read it back."
            onRetry={() => void order.refetch()}
            bare
          />
          <Link to="/account/orders" className={buttonClassName({ variant: 'ghost' })}>
            See my orders
          </Link>
        </div>
      </Container>
    )
  }

  return (
    <Container>
      <div className="checkout-status" aria-live="polite" aria-busy="true">
        <span className="checkout-status__spinner" aria-hidden="true" />

        <h1 className="checkout-status__title">Confirming your payment</h1>

        <p className="checkout-status__body">
          This usually takes a second or two. We’re waiting to hear from our payment provider
          rather than taking your browser’s word for it — please don’t close this tab.
        </p>

        <p className="checkout-status__meta">
          Order <strong>{orderNumber}</strong>
        </p>
      </div>
    </Container>
  )
}
