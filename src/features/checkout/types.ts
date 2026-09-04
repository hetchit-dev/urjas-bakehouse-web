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
}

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
 * What a payment provider would need.
 *
 * `provider` and `clientSecret` are `null` because none is connected: v1 is
 * paid at the counter. The amount is here, decided by the server, which is the
 * only part Stripe actually needs from us — a PaymentIntent is
 * `{ amount: amountCents, currency: currency.toLowerCase() }`.
 */
export interface PaymentIntentSeam {
  required: boolean
  provider: 'stripe' | null
  method: 'pay_at_pickup'
  amountCents: number
  currency: string
  clientSecret: string | null
}

export interface CheckoutQuote {
  lines: readonly QuotedLine[]
  rejected: readonly RejectedLine[]
  totals: CheckoutTotals
  /** True when this basket could be ordered exactly as it stands. */
  fulfillable: boolean
  pickup: { leadTimeHours: number; location?: string }
  payment: PaymentIntentSeam
}

export interface PlacedOrder {
  orderId: string
  orderNumber: string
  /** True when this response is a previous attempt's order, returned again. */
  reused: boolean
  status: 'pending_payment'
  paymentStatus: 'unpaid'
  totals: CheckoutTotals
  pickup: { date: string; window?: string; location?: string }
  payment: PaymentIntentSeam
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
