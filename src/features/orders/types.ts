import type { BadgeTone } from '@/components/ui'

/**
 * Order domain types.
 *
 * ## No orders exist yet
 *
 * The `orders` and `order_items` tables are provisioned and the only thing that
 * can write to them — the `create-order` Appwrite Function
 * (`functions/create-order/`) — is built. Nothing has placed an order yet
 * because the checkout screens are the next phase, so the empty state a
 * customer sees is a **true** statement about their account rather than a
 * placeholder standing in for invented history.
 *
 * These types are what the function actually produces, verified by parsing rows
 * it wrote: see docs/IMPLEMENTATION_PLAN.md §12.
 *
 * ## Snapshots, not references
 *
 * An order item carries `productName`, `unitPriceCents` and the chosen options
 * copied in at the time of purchase. It never re-reads them from the catalogue:
 * a price change or a renamed product must not rewrite what somebody already
 * bought.
 */

export const ORDER_STATUSES = [
  'pending_payment',
  'confirmed',
  'preparing',
  'ready',
  'completed',
  'cancelled',
  'refunded',
] as const

export type OrderStatus = (typeof ORDER_STATUSES)[number]

export const PAYMENT_STATUSES = ['unpaid', 'processing', 'paid', 'failed', 'refunded'] as const

export type PaymentStatus = (typeof PAYMENT_STATUSES)[number]

export type PaymentMethod = 'stripe' | 'pay_at_pickup'

/** Customer-facing wording. Deliberately not the raw enum. */
export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending_payment: 'Awaiting payment',
  confirmed: 'Confirmed',
  preparing: 'Being baked',
  ready: 'Ready for pickup',
  completed: 'Collected',
  cancelled: 'Cancelled',
  refunded: 'Refunded',
}

export const ORDER_STATUS_TONES: Record<OrderStatus, BadgeTone> = {
  pending_payment: 'neutral',
  confirmed: 'blue',
  preparing: 'gold',
  ready: 'green',
  completed: 'chocolate',
  cancelled: 'danger',
  refunded: 'neutral',
}

/** One line of explanation under the status, so the badge is not the only cue. */
export const ORDER_STATUS_DESCRIPTIONS: Record<OrderStatus, string> = {
  pending_payment: "We'll start once payment is complete.",
  confirmed: "We've got your order and it's in the queue.",
  preparing: "It's being made now.",
  ready: 'Ready to collect during your pickup window.',
  completed: 'Collected. We hope it was good.',
  cancelled: 'This order was cancelled.',
  refunded: 'This order was refunded.',
}

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  unpaid: 'Unpaid',
  processing: 'Payment processing',
  paid: 'Paid',
  failed: 'Payment failed',
  refunded: 'Refunded',
}

/**
 * The order stages a customer passes through, in order.
 *
 * `cancelled` and `refunded` are deliberately absent: they are exits from the
 * sequence, not steps along it, and drawing them as a further stage would
 * suggest a cancelled order is still progressing.
 */
export const ORDER_PROGRESS: readonly OrderStatus[] = [
  'confirmed',
  'preparing',
  'ready',
  'completed',
]

export function isTerminatedStatus(status: OrderStatus): boolean {
  return status === 'cancelled' || status === 'refunded'
}

export interface OrderItem {
  id: string
  orderId: string
  productId: string
  /** Snapshot of the name at purchase. Never re-read from the catalogue. */
  productName: string
  productSlug?: string
  /** The SKU as it read at purchase — a cake takes its variant's. */
  sku?: string
  imageFileId?: string
  type: 'standard' | 'cake'
  variantLabel?: string
  weightGrams?: number
  flavourLabel?: string
  message?: string
  unitPriceCents: number
  quantity: number
  lineTotalCents: number
  /** Position on the receipt, fixed at creation so the lines cannot reshuffle. */
  lineNumber: number
}

/** Everything the order list needs. The detail page loads `Order`. */
export interface OrderSummary {
  id: string
  orderNumber: string
  status: OrderStatus
  paymentStatus: PaymentStatus
  totalCents: number
  currency: string
  itemCount: number
  pickupDate: string
  pickupWindow?: string
  placedAt: string
}

export interface Order extends OrderSummary {
  email: string
  firstName: string
  lastName?: string
  phone: string
  paymentMethod?: PaymentMethod
  subtotalCents: number
  pickupFeeCents: number
  taxCents: number
  discountCents: number
  pickupLocation?: string
  customerNote?: string
  confirmedAt?: string
  readyAt?: string
  completedAt?: string
  cancelledAt?: string
  items: readonly OrderItem[]
}
