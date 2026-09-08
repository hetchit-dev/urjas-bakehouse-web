import { Button } from '@/components/ui'

import type { RejectedLine } from '../types'

import './checkout.css'

interface BasketChangesProps {
  rejected: readonly RejectedLine[]
  /** Removes exactly these lines from the basket, so checkout can continue. */
  onRemove: () => void
  busy?: boolean
}

/**
 * What changed between adding something and paying for it.
 *
 * The catalogue is re-read at checkout, so a basket can disagree with the shop:
 * a cake sold out, a weight was retired, a product was taken down. That is an
 * ordinary thing to happen, not a failure, and the customer is owed the
 * specifics — which item, and why — rather than "something went wrong".
 *
 * `role="alert"` because this appears in response to an action and changes what
 * the customer is about to buy. It is the one thing on the page they must not
 * miss.
 *
 * The only action offered removes precisely the affected lines. The server
 * refuses an order containing any of them, and it is right to: quietly
 * dropping them and charging for the rest would be deciding, on somebody's
 * behalf, that they still wanted the other four things.
 */
export function BasketChanges({ rejected, onRemove, busy = false }: BasketChangesProps) {
  if (rejected.length === 0) return null

  const one = rejected.length === 1

  return (
    <section className="checkout-changes" role="alert" aria-labelledby="checkout-changes-title">
      <h2 id="checkout-changes-title" className="checkout-changes__title">
        {one ? 'One item in your basket has changed' : `${String(rejected.length)} items in your basket have changed`}
      </h2>

      <ul className="checkout-changes__list">
        {rejected.map((line) => (
          <li key={line.lineId}>{line.message}</li>
        ))}
      </ul>

      <p className="checkout-changes__note">
        We can’t place an order that includes {one ? 'it' : 'them'}. Remove{' '}
        {one ? 'it' : 'them'} to carry on with the rest of your basket.
      </p>

      <Button variant="secondary" onClick={onRemove} loading={busy}>
        {one ? 'Remove it and continue' : 'Remove them and continue'}
      </Button>
    </section>
  )
}
