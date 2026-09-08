import { useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

import { Container } from '@/components/layout/Container'
import { ErrorState } from '@/components/feedback/ErrorState'
import { Button, Skeleton, SkeletonGroup } from '@/components/ui'
import { buttonClassName } from '@/components/ui/buttonStyles'

import { goToPayment } from '../api/checkoutClient'
import { usePaymentSession, useOrderView } from '../api/queries'
import { OrderReceipt } from '../components/OrderReceipt'
import { isSettled, orderPath, readOrderParams } from '../orderParams'
import { CheckoutFailure } from '../types'

import '../components/checkout.css'

/**
 * `/checkout/payment-failed` — the payment did not complete.
 *
 * Three different things bring somebody here and they need different answers:
 *
 * - **They pressed back on Stripe's page.** Nothing is wrong. The order is
 *   placed, the stock is held, and the only thing missing is the money —
 *   so the page leads with paying again.
 * - **The card was declined.** Same shape, different cause. Retrying with
 *   another card is the whole remedy, and the order is unchanged.
 * - **The session expired.** The reservation has gone back on the shelf and
 *   the order is cancelled. Retrying is not possible and the page says so
 *   rather than offering a button that would fail.
 *
 * The order is read from the server rather than inferred from the URL, so a
 * customer who lands here **after** the webhook confirmed their payment — the
 * two do race — is sent to the confirmation instead of being told something
 * went wrong with a payment that worked.
 */
export function PaymentFailedPage() {
  const { search } = useLocation()
  const navigate = useNavigate()
  const { orderNumber, token } = readOrderParams(search)
  const reason = new URLSearchParams(search).get('reason')

  const order = useOrderView(orderNumber, token)
  const session = usePaymentSession()
  const data = order.data

  useEffect(() => {
    if (data === undefined || orderNumber === null || !isSettled(data)) return
    void navigate(orderPath('/checkout/confirmation', orderNumber, token), { replace: true })
  }, [data, navigate, orderNumber, token])

  if (orderNumber === null) {
    return (
      <Container>
        <div className="checkout-status">
          <ErrorState
            title="We don’t know which order this is"
            description="The link is missing its order reference."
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
            <Skeleton height="10rem" />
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
            description="Check the link you followed — it needs the order reference it was sent with."
            showHomeLink
            bare
          />
        </div>
      </Container>
    )
  }

  const failure = session.error instanceof CheckoutFailure ? session.error : null

  const retry = () => {
    session.mutate(
      { orderNumber, ...(token === null ? {} : { token }) },
      {
        onSuccess: (result) => {
          if (result.checkoutUrl !== null) goToPayment(result.checkoutUrl)
        },
      },
    )
  }

  return (
    <Container>
      <div className="checkout-status checkout-status--start">
        <h1 className="checkout-status__title">
          {data.canRetryPayment ? 'Your payment didn’t go through' : 'This order has been released'}
        </h1>

        <p className="checkout-status__body">
          {data.canRetryPayment ? (
            <>
              {reason === 'cancelled'
                ? 'You came back before finishing payment, so nothing has been charged.'
                : 'Nothing has been charged.'}{' '}
              Your order <strong>{orderNumber}</strong> is still held — you can pay for it now.
            </>
          ) : (
            <>
              Order <strong>{orderNumber}</strong> wasn’t paid for in time, so we’ve put the items
              back on the shelf for other customers. Nothing was charged.
            </>
          )}
        </p>

        {failure !== null ? (
          <ErrorState title="We couldn’t start a new payment" description={failure.message} bare size="sm" />
        ) : null}

        <div className="checkout-status__actions">
          {data.canRetryPayment ? (
            <Button size="lg" onClick={retry} loading={session.isPending} loadingLabel="Taking you to payment">
              Pay for this order
            </Button>
          ) : (
            <Link to="/shop" className={buttonClassName({ variant: 'primary', size: 'lg' })}>
              Back to the shop
            </Link>
          )}

          <Link to="/cart" className={buttonClassName({ variant: 'ghost' })}>
            Back to my basket
          </Link>
        </div>

        <OrderReceipt order={data} />
      </div>
    </Container>
  )
}
