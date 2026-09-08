import { useEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router-dom'

import { Container } from '@/components/layout/Container'
import { ErrorState } from '@/components/feedback/ErrorState'
import { Skeleton, SkeletonGroup } from '@/components/ui'
import { buttonClassName } from '@/components/ui/buttonStyles'
import { cartActions } from '@/features/cart/hooks/useCart'
import { OrderStatusBadge } from '@/features/orders/components/OrderStatusBadge'
import { formatDateTime } from '@/lib/format/date'

import { useOrderView } from '../api/queries'
import { OrderReceipt } from '../components/OrderReceipt'
import { isSettled, orderPath, readOrderParams } from '../orderParams'
import type { PlacedOrderView } from '../types'

import '../components/checkout.css'

/**
 * `/checkout/confirmation` — what actually happened.
 *
 * ## It reports, it does not congratulate
 *
 * The heading is decided by the order's **stored payment state**, not by the
 * fact that somebody reached this URL. A customer who arrives with an unpaid
 * order is told it is unpaid and shown how to pay; one whose card is still
 * settling is told that. "Thank you, your order is confirmed" appears only when
 * a signature-verified webhook from Stripe has said the money arrived.
 *
 * That distinction is the whole point of the design. A success page that
 * believes its own URL is a page that tells people they have bought something
 * they have not.
 *
 * ## It does not claim an email was sent
 *
 * Because none is. `send-order-email` is a later phase, and a page that says
 * "we've emailed you" to somebody who will never receive one turns a working
 * order into a support call. The wording says what is true today — the order is
 * placed, here is its number, here is where to find it — and gains the email
 * sentence when there is an email.
 *
 * ## Clearing the basket
 *
 * Only once the order is settled, and only once. Clearing it at submit time
 * would leave somebody whose payment failed with no basket and no order — the
 * worst of both. Holding it until here means a failed payment can still be
 * retried, and an abandoned one leaves the basket exactly as it was.
 */
export function OrderConfirmationPage() {
  const { search } = useLocation()
  const { orderNumber, token } = readOrderParams(search)

  const order = useOrderView(orderNumber, token, { poll: true })
  const data = order.data
  const cleared = useRef(false)

  useEffect(() => {
    if (cleared.current || data === undefined || !isSettled(data)) return
    cleared.current = true
    cartActions.clear()
  }, [data])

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

  if (order.isPending) {
    return (
      <Container>
        <div className="checkout-status">
          <SkeletonGroup>
            <Skeleton height="2.5rem" />
            <Skeleton height="12rem" />
          </SkeletonGroup>
        </div>
      </Container>
    )
  }

  if (order.isError || data === undefined) {
    return (
      <Container>
        <div className="checkout-status">
          <ErrorState
            error={order.error}
            title="We couldn’t find that order"
            description="If you have just ordered, keep the link you were given — it is the way back to this order. Otherwise please get in touch and we’ll help."
            showHomeLink
            bare
          />
        </div>
      </Container>
    )
  }

  return (
    <Container>
      <div className="checkout-status checkout-status--start">
        <Headline order={data} orderNumber={orderNumber} token={token} />

        <p className="checkout-status__meta">
          Order <strong>{data.orderNumber}</strong> · placed {formatDateTime(data.placedAt)}
        </p>

        <p className="checkout-status__status">
          <OrderStatusBadge status={data.status} />
        </p>

        <OrderReceipt order={data} />

        <div className="checkout-status__actions">
          <Link to="/shop" className={buttonClassName({ variant: 'primary' })}>
            Keep shopping
          </Link>
          <Link to="/account/orders" className={buttonClassName({ variant: 'ghost' })}>
            My orders
          </Link>
        </div>
      </div>
    </Container>
  )
}

/**
 * The heading and the sentence under it.
 *
 * Five different things can be true when somebody lands here, and telling them
 * apart matters more than a single reassuring line would: an unpaid order needs
 * an action, a settling one needs patience, a cancelled one needs an
 * explanation, and only a paid one deserves a thank you.
 */
function Headline({
  order,
  orderNumber,
  token,
}: {
  order: PlacedOrderView
  orderNumber: string
  token: string | null
}) {
  if (order.status === 'cancelled') {
    return (
      <>
        <h1 className="checkout-status__title">This order was cancelled</h1>
        <p className="checkout-status__body">
          It wasn’t paid for in time, so the items went back on the shelf. Nothing was charged.
        </p>
      </>
    )
  }

  if (order.paymentStatus === 'refunded') {
    return (
      <>
        <h1 className="checkout-status__title">This order was refunded</h1>
        <p className="checkout-status__body">
          The money is on its way back to your card. It usually takes a few working days.
        </p>
      </>
    )
  }

  if (order.paymentStatus === 'processing') {
    return (
      <>
        <h1 className="checkout-status__title">Your payment is still settling</h1>
        <p className="checkout-status__body">
          Your order is placed. We won’t start baking until the payment clears — check back here
          in a few minutes, or find it under My orders.
        </p>
      </>
    )
  }

  if (!isSettled(order) && order.canRetryPayment) {
    return (
      <>
        <h1 className="checkout-status__title">Your order isn’t paid for yet</h1>
        <p className="checkout-status__body">
          We’re holding <strong>{orderNumber}</strong> for you, but nothing has been charged and we
          won’t start baking until it has been.
        </p>
        <p className="checkout-status__body">
          <Link
            to={orderPath('/checkout/payment-failed', orderNumber, token)}
            className={buttonClassName({ variant: 'primary' })}
          >
            Pay for this order
          </Link>
        </p>
      </>
    )
  }

  if (order.paymentMethod === 'pay_at_pickup') {
    return (
      <>
        <h1 className="checkout-status__title">Thank you — your order is in</h1>
        <p className="checkout-status__body">
          We’ll be in touch on <strong>{order.customer.email}</strong> to confirm. You’ll pay when
          you collect.
        </p>
      </>
    )
  }

  return (
    <>
      <h1 className="checkout-status__title">Thank you — your order is confirmed</h1>
      <p className="checkout-status__body">
        Your payment went through. Keep your order number — it’s how we’ll find your order at the
        counter.
      </p>
    </>
  )
}
