import {
  ORDER_PROGRESS,
  ORDER_STATUS_DESCRIPTIONS,
  ORDER_STATUS_LABELS,
  isTerminatedStatus,
} from '../types'
import type { OrderStatus } from '../types'

import './order-progress.css'

interface OrderProgressProps {
  status: OrderStatus
}

/**
 * How far along an order is.
 *
 * ## Cancelled and refunded are not stages
 *
 * They are exits from the sequence, so drawing them as a further step would
 * suggest a cancelled order is still moving. Those states get a single plain
 * statement instead.
 *
 * ## `pending_payment` is before the line starts
 *
 * An unpaid order has not entered the kitchen queue. Showing it as step one
 * would imply work has begun on something nobody has paid for.
 *
 * The list is ordered and each step says in words whether it is done, current
 * or still to come — `aria-current="step"` marks the present one — so the
 * sequence is followable without seeing the connecting line.
 */
export function OrderProgress({ status }: OrderProgressProps) {
  if (isTerminatedStatus(status)) {
    return (
      <p className="order-progress__terminated">{ORDER_STATUS_DESCRIPTIONS[status]}</p>
    )
  }

  const currentIndex = ORDER_PROGRESS.indexOf(status)

  return (
    <ol className="order-progress" aria-label="Order progress">
      {ORDER_PROGRESS.map((stage, index) => {
        const state =
          currentIndex === -1
            ? 'upcoming'
            : index < currentIndex
              ? 'done'
              : index === currentIndex
                ? 'current'
                : 'upcoming'

        return (
          <li
            key={stage}
            className={`order-progress__step order-progress__step--${state}`}
            aria-current={state === 'current' ? 'step' : undefined}
          >
            <span className="order-progress__marker" aria-hidden="true" />
            <span className="order-progress__label">
              {ORDER_STATUS_LABELS[stage]}
              <span className="order-progress__state"> — {state === 'done' ? 'done' : state === 'current' ? 'now' : 'to come'}</span>
            </span>
          </li>
        )
      })}
    </ol>
  )
}
