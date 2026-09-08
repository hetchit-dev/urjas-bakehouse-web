import { z } from 'zod'

import { optionalColumn, optionalText } from '@/lib/schema/appwriteColumns'

import { ORDER_STATUSES, PAYMENT_STATUSES } from './types'
import type {
  CheckoutQuote,
  PlacedOrder,
  PlacedOrderView,
  RejectedLine,
  RejectionReason,
} from './types'

/**
 * Parsing what the checkout function sends back.
 *
 * The function is ours, so this is not defence against a hostile server — it is
 * defence against a **version mismatch**. The browser is a cached bundle that
 * may be days older than the deployed function, and the failure mode of a cast
 * is a receipt rendering `$NaN` or a confirmation page with no order number on
 * it. Parsing turns that into one error, at the boundary, naming the field.
 *
 * The shared `optionalText`/`optionalColumn` helpers are reused because the
 * function omits absent fields the same way Appwrite does, and because a value
 * that arrives as `null` rather than missing should mean the same thing here as
 * it does in a row.
 */

const centsSchema = z.int().min(0).max(10_000_000)

const totalsSchema = z.object({
  subtotalCents: centsSchema,
  pickupFeeCents: centsSchema,
  taxCents: centsSchema,
  discountCents: centsSchema,
  totalCents: centsSchema,
  itemCount: z.int().min(0).max(10_000),
  currency: z.string().length(3),
})

const paymentMethodSchema = z.enum(['stripe', 'pay_at_pickup'])

const paymentSchema = z.object({
  required: z.boolean(),
  provider: z.literal('stripe').nullable(),
  method: paymentMethodSchema,
  amountCents: centsSchema,
  currency: z.string().length(3),
  /*
   * Stripe's hosted payment page. Validated as a URL rather than a string
   * because this value is handed to `location.assign` — the one place in the
   * app where a bad value from the network becomes a navigation.
   */
  checkoutUrl: z.url().nullable(),
  paymentError: optionalText(64),
})

const pickupSlotSchema = z.object({
  id: z.string().min(1).max(64),
  date: z.string().min(1).max(64),
  label: z.string().min(1).max(64),
  remaining: z.int().min(0).max(1000),
})

const quotedLineSchema = z.object({
  clientLineId: z.string().min(1).max(512),
  productId: z.string().min(1).max(64),
  productName: z.string().min(1).max(200),
  productSlug: optionalText(200),
  sku: optionalText(64),
  imageFileId: optionalText(64),
  type: z.enum(['standard', 'cake']),
  variantId: optionalText(64),
  variantLabel: optionalText(64),
  weightGrams: optionalColumn(z.int().min(0).max(10_000)),
  flavourId: optionalText(64),
  flavourLabel: optionalText(64),
  message: optionalText(200),
  unitPriceCents: centsSchema,
  quantity: z.int().min(1).max(1000),
  lineTotalCents: centsSchema,
})

export const REJECTION_REASONS = [
  'product_missing',
  'product_unavailable',
  'variant_required',
  'variant_missing',
  'variant_unavailable',
  'flavour_required',
  'flavour_missing',
  'flavour_unavailable',
  'message_not_allowed',
  'message_too_long',
  'out_of_stock',
  'insufficient_stock',
] as const

const rejectedLineSchema = z.object({
  clientLineId: z.string().min(1).max(512),
  productId: z.string().min(1).max(64),
  reason: z.enum(REJECTION_REASONS),
  message: z.string().min(1).max(500),
  available: optionalColumn(z.int().min(0).max(100_000)),
})

const quoteSchema = z.object({
  lines: z.array(quotedLineSchema),
  rejected: z.array(rejectedLineSchema),
  totals: totalsSchema,
  fulfillable: z.boolean(),
  pickup: z.object({
    leadTimeHours: z.int().min(0).max(8760),
    location: optionalText(400),
    slots: z.array(pickupSlotSchema).default([]),
  }),
  payment: paymentSchema,
})

const placedOrderSchema = z.object({
  orderNumber: z.string().min(1).max(32),
  accessToken: z.string().max(64),
  reused: z.boolean(),
  status: z.enum(ORDER_STATUSES),
  paymentStatus: z.enum(PAYMENT_STATUSES),
  paymentMethod: paymentMethodSchema.nullable(),
  canRetryPayment: z.boolean(),
  totals: totalsSchema,
  pickup: z.object({
    date: z.string().min(1).max(64),
    window: optionalText(64),
    location: optionalText(400),
  }),
  payment: paymentSchema,
})

/*
 * The read-back projection uses `null` where the order holds nothing, rather
 * than omitting the key. That is a different convention from the request and
 * quote shapes above, and deliberately so: this is a view of a stored row,
 * where "we have no pickup window for this order" is a fact, not an absence.
 */
const nullableText = (max: number) => z.string().max(max).nullable()

const placedOrderLineSchema = z.object({
  lineNumber: z.int().min(0).max(1000),
  productId: z.string().min(1).max(64),
  productName: z.string().min(1).max(200),
  productSlug: nullableText(200),
  sku: nullableText(64),
  imageFileId: nullableText(64),
  type: z.enum(['standard', 'cake']),
  variantLabel: nullableText(64),
  weightGrams: z.int().min(0).max(10_000).nullable(),
  flavourLabel: nullableText(64),
  message: nullableText(200),
  unitPriceCents: centsSchema,
  quantity: z.int().min(1).max(1000),
  lineTotalCents: centsSchema,
})

const placedOrderViewSchema = z.object({
  orderNumber: z.string().min(1).max(32),
  placedAt: z.string().min(1).max(64),
  status: z.enum(ORDER_STATUSES),
  paymentStatus: z.enum(PAYMENT_STATUSES),
  paymentMethod: paymentMethodSchema.nullable(),
  canRetryPayment: z.boolean(),
  customer: z.object({
    firstName: z.string().min(1).max(100),
    lastName: nullableText(100),
    email: z.string().max(320),
    phone: nullableText(32),
  }),
  pickup: z.object({
    date: z.string().min(1).max(64),
    window: nullableText(64),
    location: nullableText(400),
  }),
  note: nullableText(2000),
  totals: totalsSchema,
  lines: z.array(placedOrderLineSchema),
})

const paymentSessionSchema = z.object({
  orderNumber: z.string().min(1).max(32),
  payment: paymentSchema,
})

/** The envelope every route answers with. See `functions/create-order/src/http.js`. */
export const envelopeSchema = z.union([
  z.object({ ok: z.literal(true), requestId: z.string(), data: z.unknown() }),
  z.object({
    ok: z.literal(false),
    requestId: z.string(),
    error: z.object({
      code: z.string(),
      message: z.string(),
      fields: z.record(z.string(), z.string()).optional(),
      lines: z.array(rejectedLineSchema).optional(),
    }),
  }),
])

/*
 * `clientLineId` is what the wire calls it — the browser's handle for a line,
 * to distinguish it from anything the server owns. It is `lineId` everywhere in
 * the UI, and renaming it here rather than in a component keeps that word out
 * of the rest of the feature.
 */
const withLineId = <T extends { clientLineId: string }>({ clientLineId, ...rest }: T) => ({
  lineId: clientLineId,
  ...rest,
})

/**
 * `{ a: string | undefined }` → `{ a?: string }`.
 *
 * Zod hands back every optional key present and set to `undefined`, which under
 * `exactOptionalPropertyTypes` is a different type from an absent key — and the
 * absent one is what the domain types declare. Elsewhere in this codebase that
 * gap is closed with a conditional spread per field; a quoted line has eight
 * optional fields across two mappers, so it is closed once here instead.
 */
type ExactOptional<T> = {
  [K in keyof T as undefined extends T[K] ? never : K]: T[K]
} & {
  [K in keyof T as undefined extends T[K] ? K : never]?: Exclude<T[K], undefined>
}

function dropUndefined<T extends object>(value: T): ExactOptional<T> {
  return Object.fromEntries(
    Object.entries(value).filter(([, v]) => v !== undefined),
  ) as ExactOptional<T>
}

/** Shared with the error path in `checkoutClient`, which reads the same shape. */
export function toRejectedLines(
  lines: readonly { clientLineId: string; productId: string; reason: RejectionReason; message: string; available?: number | undefined }[],
): RejectedLine[] {
  return lines.map((line) => dropUndefined(withLineId(line)))
}

export function toCheckoutQuote(payload: unknown): CheckoutQuote {
  const parsed = quoteSchema.parse(payload)

  return {
    lines: parsed.lines.map((line) => dropUndefined(withLineId(line))),
    rejected: toRejectedLines(parsed.rejected),
    totals: parsed.totals,
    fulfillable: parsed.fulfillable,
    pickup: dropUndefined(parsed.pickup),
    payment: dropUndefined(parsed.payment),
  }
}

export function toPlacedOrder(payload: unknown): PlacedOrder {
  const parsed = placedOrderSchema.parse(payload)
  return {
    ...parsed,
    payment: dropUndefined(parsed.payment),
    pickup: dropUndefined(parsed.pickup),
  }
}

export function toPlacedOrderView(payload: unknown): PlacedOrderView {
  return placedOrderViewSchema.parse(payload)
}

/** The reply to a request for a fresh payment session. */
export function toPaymentSession(payload: unknown): { orderNumber: string; checkoutUrl: string | null } {
  const parsed = paymentSessionSchema.parse(payload)
  return { orderNumber: parsed.orderNumber, checkoutUrl: parsed.payment.checkoutUrl }
}
