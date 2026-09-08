/**
 * The checkout wire format.
 *
 * These describe what the `create-order` Appwrite Function accepts and returns
 * (`functions/create-order/`). They are deliberately a *different* shape from
 * the cart: a `CartLine` carries a name, a price and an image so the drawer can
 * render without a round trip, and none of that is allowed anywhere near a
 * request. What crosses the wire is identifiers and quantities.
 *
 * The rule the whole feature exists to enforce, from
 * docs/IMPLEMENTATION_PLAN.md §12: **the browser never sends a price and never
 * sends a total.** `buildQuoteLines` in `cartRequest.ts` is what makes that
 * structural rather than a convention — there is no field here to put one in.
 */

/** One basket line, as the browser is allowed to describe it. */
export interface CheckoutLineRequest {
  /** The cart's own line id, echoed back so a response can be matched to a row. */
  lineId: string
  productId: string
  quantity: number
  /** `product_variants.$id` — which weight, for a cake. */
  variantId?: string
  /** `cake_flavours.$id` — which flavour, for a cake. */
  flavourId?: string
  message?: string
}

export interface CheckoutPickupRequest {
  /** ISO 8601. */
  date: string
  /** `pickup_slots.$id`, when the shop publishes slots. */
  slotId?: string
}

/** A published collection window with room left in it. */
export interface PickupSlot {
  id: string
  /** ISO 8601. */
  date: string
  /** "Saturday morning", or "09:00–12:00" when the slot has no label. */
  label: string
  remaining: number
}

export interface CheckoutCustomer {
  firstName: string
  lastName?: string
  email: string
  phone: string
  marketingOptIn?: boolean
}

export interface QuoteRequest {
  lines: readonly CheckoutLineRequest[]
  pickup?: CheckoutPickupRequest
}

export interface PlaceOrderRequest extends QuoteRequest {
  /**
   * A value the browser generates once per checkout attempt and reuses on every
   * retry of that attempt. It is what makes a double-tapped "Place order" one
   * order rather than two.
   */
  idempotencyKey: string
  customer: CheckoutCustomer
  pickup: CheckoutPickupRequest
  note?: string
  /**
   * Which way to pay. Whether the chosen one is *available* is the server's
   * decision — asking to pay by card when no Stripe key is configured is
   * refused rather than quietly downgraded, because somebody would otherwise
   * turn up to collect a cake they believe they have paid for.
   */
  paymentMethod: PaymentMethodChoice
}

export type PaymentMethodChoice = 'stripe' | 'pay_at_pickup'

/* -------------------------------------------------------------------------- */
/*  Responses                                                                 */
/* -------------------------------------------------------------------------- */

/**
 * A line as the **server** priced it.
 *
 * Every field is the server's answer, including the name and the picture. A UI
 * showing a quote should render these rather than the cart's copies, so what
 * the customer confirms is what the server will write.
 */
export interface QuotedLine {
  lineId: string
  productId: string
  productName: string
  productSlug?: string
  sku?: string
  imageFileId?: string
  type: 'standard' | 'cake'
  variantId?: string
  variantLabel?: string
  weightGrams?: number
  flavourId?: string
  flavourLabel?: string
  message?: string
  unitPriceCents: number
  quantity: number
  lineTotalCents: number
}

/** Why a line could not be ordered. Machine-readable; `message` is the wording. */
export type RejectionReason =
  | 'product_missing'
  | 'product_unavailable'
  | 'variant_required'
  | 'variant_missing'
  | 'variant_unavailable'
  | 'flavour_required'
  | 'flavour_missing'
  | 'flavour_unavailable'
  | 'message_not_allowed'
  | 'message_too_long'
  | 'out_of_stock'
  | 'insufficient_stock'

export interface RejectedLine {
  lineId: string
  productId: string
  reason: RejectionReason
  /** Written for a customer to read, and specific: names the item and the number. */
  message: string
  /** How many are left, for the two stock reasons. */
  available?: number
}

export interface CheckoutTotals {
  subtotalCents: number
  pickupFeeCents: number
  taxCents: number
  discountCents: number
  totalCents: number
  /** Items, not lines — three brownies count as three. */
  itemCount: number
  currency: string
}

/**
 * How this order is to be paid for, and for how much.
 *
 * `provider` is what the **server** has configured, not what the browser was
 * built with. A `null` provider means no payment processor is connected and the
 * order is settled at the counter; `'stripe'` means card payment is live.
 *
 * `checkoutUrl` is Stripe's hosted payment page for this specific order. When
 * it is present the browser's entire job is to navigate to it — there is no
 * Stripe script, no publishable key and no card field anywhere in this
 * application. When it is `null` on a card order, the session could not be
 * created and the customer is sent to the payment-failure screen, which can ask
 * for a fresh one.
 */
export interface PaymentPlan {
  required: boolean
  provider: 'stripe' | null
  method: PaymentMethodChoice
  amountCents: number
  currency: string
  checkoutUrl: string | null
  /** Set when a payment session could not be created. The order still exists. */
  paymentError?: string
}

export interface CheckoutQuote {
  lines: readonly QuotedLine[]
  rejected: readonly RejectedLine[]
  totals: CheckoutTotals
  /** True when this basket could be ordered exactly as it stands. */
  fulfillable: boolean
  pickup: {
    leadTimeHours: number
    location?: string
    /** Empty when the bakehouse publishes no windows — then ask for a date. */
    slots: readonly PickupSlot[]
  }
  payment: PaymentPlan
}

export const ORDER_STATUSES = [
  'pending_payment',
  'confirmed',
  'preparing',
  'ready',
  'completed',
  'cancelled',
  'refunded',
] as const

export type CheckoutOrderStatus = (typeof ORDER_STATUSES)[number]

export const PAYMENT_STATUSES = ['unpaid', 'processing', 'paid', 'failed', 'refunded'] as const

export type CheckoutPaymentStatus = (typeof PAYMENT_STATUSES)[number]

export interface PlacedOrder {
  orderNumber: string
  /**
   * An unguessable read capability for this one order, used in the
   * confirmation URL. It is what lets a **guest** — who has no account and
   * therefore no row permission — see the order they just placed.
   */
  accessToken: string
  /** True when this response is a previous attempt's order, returned again. */
  reused: boolean
  status: CheckoutOrderStatus
  paymentStatus: CheckoutPaymentStatus
  paymentMethod: PaymentMethodChoice | null
  canRetryPayment: boolean
  totals: CheckoutTotals
  pickup: { date: string; window?: string; location?: string }
  payment: PaymentPlan
}

/* -------------------------------------------------------------------------- */
/*  Reading an order back                                                     */
/* -------------------------------------------------------------------------- */

/**
 * One line of a placed order, exactly as it was recorded.
 *
 * A snapshot, not a live product: the name, the price and the options are what
 * they were at purchase. A price change afterwards must not rewrite what
 * somebody already bought.
 */
export interface PlacedOrderLine {
  lineNumber: number
  productId: string
  productName: string
  productSlug: string | null
  sku: string | null
  imageFileId: string | null
  type: 'standard' | 'cake'
  variantLabel: string | null
  weightGrams: number | null
  flavourLabel: string | null
  message: string | null
  unitPriceCents: number
  quantity: number
  lineTotalCents: number
}

/**
 * An order read back from the server.
 *
 * The confirmation, payment-loading and payment-failure screens all render
 * this — never anything held from before the redirect. Coming back from Stripe
 * proves a browser followed a URL and nothing more, so what is shown is
 * whatever state the **webhook** has left the order in.
 *
 * Fields use `null` rather than being optional because this is a projection of
 * a stored row, where "we hold nothing for that" is a fact worth stating.
 */
export interface PlacedOrderView {
  orderNumber: string
  placedAt: string
  status: CheckoutOrderStatus
  paymentStatus: CheckoutPaymentStatus
  paymentMethod: PaymentMethodChoice | null
  /** Whether this order is still waiting for money it could be given. */
  canRetryPayment: boolean
  customer: { firstName: string; lastName: string | null; email: string; phone: string | null }
  pickup: { date: string; window: string | null; location: string | null }
  note: string | null
  totals: CheckoutTotals
  lines: readonly PlacedOrderLine[]
}

/* -------------------------------------------------------------------------- */
/*  Failure                                                                   */
/* -------------------------------------------------------------------------- */

export type CheckoutErrorCode =
  | 'bad_request'
  | 'unauthorized'
  | 'not_found'
  | 'cart_changed'
  | 'conflict'
  | 'misconfigured'
  | 'server_error'
  | 'unreachable'

/**
 * A checkout that did not go through.
 *
 * Carries the two things a form needs: `fields`, keyed by the same paths the
 * request used (`customer.email`, `pickup.date`), and `lines`, the per-line
 * rejections behind a `cart_changed`. Both are optional — a `server_error` has
 * neither.
 */
export class CheckoutFailure extends Error {
  readonly code: CheckoutErrorCode
  readonly fields: Readonly<Record<string, string>>
  readonly lines: readonly RejectedLine[]
  /** Appears in the function's logs. Worth showing on a support page. */
  readonly requestId?: string

  constructor(
    code: CheckoutErrorCode,
    message: string,
    extra: {
      fields?: Record<string, string>
      lines?: readonly RejectedLine[]
      requestId?: string
      /** The underlying throw, for logging. Never rendered. */
      cause?: unknown
    } = {},
  ) {
    super(message, extra.cause === undefined ? undefined : { cause: extra.cause })
    this.name = 'CheckoutFailure'
    this.code = code
    this.fields = extra.fields ?? {}
    this.lines = extra.lines ?? []
    if (extra.requestId !== undefined) this.requestId = extra.requestId
  }
}
