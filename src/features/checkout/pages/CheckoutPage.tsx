import { useCallback, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'

import { Container } from '@/components/layout/Container'
import { EmptyState } from '@/components/feedback/EmptyState'
import { ErrorState } from '@/components/feedback/ErrorState'
import { Skeleton, SkeletonGroup } from '@/components/ui'
import { buttonClassName } from '@/components/ui/buttonStyles'
import { authKeys } from '@/features/auth/authContext'
import { getProfile } from '@/features/auth/api/authRepository'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { cartActions, useCartLines } from '@/features/cart/hooks/useCart'

import { usePlaceOrder, useCheckoutQuote } from '../api/queries'
import { goToPayment } from '../api/checkoutClient'
import { buildQuoteLines, newIdempotencyKey } from '../cartRequest'
import { BasketChanges } from '../components/BasketChanges'
import { CheckoutForm } from '../components/CheckoutForm'
import { CheckoutSummary } from '../components/CheckoutSummary'
import type { CheckoutFormOutput, CheckoutFormValues } from '../formSchema'
import { CheckoutFailure } from '../types'
import type { CheckoutQuote } from '../types'

import '../components/checkout.css'

/**
 * `/checkout` — the one page between a basket and an order.
 *
 * ## The prices on this page are the server's
 *
 * Nothing here is priced from the basket. The page opens by asking
 * `/checkout/quote` what these items currently cost, and every figure the
 * customer sees — and the amount on the button — comes from that answer. The
 * basket's own prices are display values read from `localStorage`, which the
 * customer controls; they are fine for browsing and are never what anybody is
 * charged.
 *
 * ## A basket that no longer matches the shop
 *
 * Between adding a cake and paying for it, it can sell out or be taken down.
 * The quote says so, per line, in words. The order is then refused by the
 * server rather than quietly shrunk — so this page shows the difference and
 * offers to remove exactly the affected lines.
 *
 * ## What happens on submit
 *
 * One call creates the order and, when cards are enabled, a Stripe Checkout
 * session with it. The customer is sent to Stripe's page; they never see a card
 * field on this site, and this application holds no Stripe credential of any
 * kind — not even a publishable one.
 */
export function CheckoutPage() {
  const lines = useCartLines()
  const navigate = useNavigate()
  const { user } = useAuth()

  const quote = useCheckoutQuote(lines)
  const placeOrder = usePlaceOrder()

  const profile = useQuery({
    queryKey: authKeys.profile(user?.id ?? ''),
    queryFn: () => getProfile(user?.id ?? ''),
    enabled: user !== null,
    staleTime: 5 * 60 * 1000,
  })

  const request = useMemo(() => buildQuoteLines(lines), [lines])
  const linesKey = JSON.stringify(request)

  /*
   * One key per checkout **attempt**, reused across every retry of it — a
   * double-tapped button, a request whose reply was lost. The server returns
   * the order the first call made rather than making a second.
   *
   * It is regenerated when the basket changes, because that is a different
   * order: keeping the key would hand back the previous one and silently ignore
   * the edit. Adjusting state during render is React's own pattern for
   * "derive from a prop that changed"; it re-renders immediately and never
   * commits the stale value.
   */
  const [attempt, setAttempt] = useState(() => ({ key: newIdempotencyKey(), forLines: linesKey }))
  if (attempt.forLines !== linesKey) {
    setAttempt({ key: newIdempotencyKey(), forLines: linesKey })
  }

  const failure = placeOrder.error instanceof CheckoutFailure ? placeOrder.error : null

  const defaults = useMemo((): Partial<CheckoutFormValues> | undefined => {
    if (user === null) return undefined

    return {
      name: user.name,
      email: user.email,
      ...(profile.data?.phone !== undefined ? { phone: profile.data.phone } : {}),
      marketingOptIn: profile.data?.marketingOptIn ?? false,
    }
  }, [user, profile.data])

  const removeRejected = useCallback(() => {
    for (const line of quote.data?.rejected ?? []) cartActions.remove(line.lineId)
  }, [quote.data])

  const submit = useCallback(
    (values: CheckoutFormOutput) => {
      const method = quote.data?.payment.provider === 'stripe' ? 'stripe' : 'pay_at_pickup'

      placeOrder.mutate(
        {
          idempotencyKey: attempt.key,
          lines: request,
          paymentMethod: method,
          ...values,
        },
        {
          onSuccess: (order) => {
            const params = `order=${encodeURIComponent(order.orderNumber)}&t=${encodeURIComponent(order.accessToken)}`

            /*
             * The order exists at this point whatever happens next, which is
             * why a failure to create the payment session is not a failure to
             * order. The customer goes to the payment screen, which can ask for
             * a fresh session against the same order.
             */
            if (order.payment.checkoutUrl !== null) {
              goToPayment(order.payment.checkoutUrl)
              return
            }

            void navigate(
              order.payment.method === 'stripe'
                ? `/checkout/payment-failed?${params}&reason=no-session`
                : `/checkout/confirmation?${params}`,
              { replace: true },
            )
          },
          /*
           * A basket that changed under them is the one failure worth
           * re-asking about: the quote is now stale, and refetching it is what
           * populates the panel explaining which item and why.
           */
          onError: (error) => {
            if (error instanceof CheckoutFailure && error.code === 'cart_changed') {
              void quote.refetch()
            }
          },
        },
      )
    },
    [attempt.key, navigate, placeOrder, quote, request],
  )

  if (lines.length === 0) {
    return (
      <Container>
        <div className="checkout-page">
          <h1 className="checkout-page__title">Checkout</h1>
          <EmptyState
            title="Your basket is empty"
            description="Add something from the shop and we’ll get it ready for collection."
            action={
              <Link to="/shop" className={buttonClassName({ variant: 'primary' })}>
                Browse the shop
              </Link>
            }
          />
        </div>
      </Container>
    )
  }

  return (
    <Container>
      <div className="checkout-page">
        <h1 className="checkout-page__title">Checkout</h1>

        {quote.isPending ? <CheckoutSkeleton /> : null}

        {quote.isError ? (
          <ErrorState
            error={quote.error}
            title="We couldn’t price your basket"
            description="Nothing has been ordered and nothing has been charged."
            onRetry={() => void quote.refetch()}
            bare
          />
        ) : null}

        {quote.data !== undefined ? (
          <CheckoutBody
            quote={quote.data}
            {...(defaults === undefined ? {} : { defaults })}
            onRemoveRejected={removeRejected}
            onSubmit={submit}
            submitting={placeOrder.isPending}
            failure={failure}
          />
        ) : null}
      </div>
    </Container>
  )
}

function CheckoutBody({
  quote,
  defaults,
  onRemoveRejected,
  onSubmit,
  submitting,
  failure,
}: {
  quote: CheckoutQuote
  defaults?: Partial<CheckoutFormValues>
  onRemoveRejected: () => void
  onSubmit: (values: CheckoutFormOutput) => void
  submitting: boolean
  failure: CheckoutFailure | null
}) {
  /*
   * A rejection can come from the quote (asked before submitting) or from the
   * order attempt (the shop changed in between). They are the same fact and get
   * the same panel; the order attempt's is newer, so it wins.
   */
  const rejected = failure?.lines.length ? failure.lines : quote.rejected

  if (quote.lines.length === 0) {
    return (
      <EmptyState
        title="Nothing in your basket is available right now"
        description={
          rejected[0]?.message ??
          'These items have sold out or been taken down since you added them.'
        }
        action={
          <Link to="/shop" className={buttonClassName({ variant: 'primary' })}>
            Back to the shop
          </Link>
        }
      />
    )
  }

  return (
    <>
      <BasketChanges rejected={rejected} onRemove={onRemoveRejected} />

      {failure !== null && failure.code !== 'cart_changed' && failure.code !== 'bad_request' ? (
        <ErrorState
          title="We couldn’t place your order"
          description={failure.message}
          bare
          size="sm"
        />
      ) : null}

      <div className="checkout-layout">
        <div className="checkout-layout__main">
          <CheckoutForm
            quote={quote}
            {...(defaults === undefined ? {} : { defaults })}
            onSubmit={onSubmit}
            submitting={submitting}
            {...(failure?.fields !== undefined ? { serverErrors: failure.fields } : {})}
          />
        </div>

        <aside className="checkout-layout__aside" aria-label="Order summary">
          <CheckoutSummary lines={quote.lines} totals={quote.totals} />
        </aside>
      </div>
    </>
  )
}

function CheckoutSkeleton() {
  return (
    <div className="checkout-layout" aria-hidden="true">
      <div className="checkout-layout__main">
        <SkeletonGroup>
          <Skeleton height="3.5rem" />
          <Skeleton height="3.5rem" />
          <Skeleton height="3.5rem" />
          <Skeleton height="3.5rem" />
        </SkeletonGroup>
      </div>
      <aside className="checkout-layout__aside">
        <Skeleton height="14rem" />
      </aside>
    </div>
  )
}
