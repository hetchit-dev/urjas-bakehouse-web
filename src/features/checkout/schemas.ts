import { z } from 'zod'

import { optionalColumn, optionalText } from '@/lib/schema/appwriteColumns'

import type { CheckoutQuote, PlacedOrder, RejectedLine, RejectionReason } from './types'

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

const paymentSchema = z.object({
  required: z.boolean(),
  provider: z.literal('stripe').nullable(),
  method: z.literal('pay_at_pickup'),
  amountCents: centsSchema,
  currency: z.string().length(3),
  clientSecret: z.string().nullable(),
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
  }),
  payment: paymentSchema,
})

const placedOrderSchema = z.object({
  orderId: z.string().min(1).max(64),
  orderNumber: z.string().min(1).max(32),
  reused: z.boolean(),
  status: z.literal('pending_payment'),
  paymentStatus: z.literal('unpaid'),
  totals: totalsSchema,
  pickup: z.object({
    date: z.string().min(1).max(64),
    window: optionalText(64),
    location: optionalText(400),
  }),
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
    payment: parsed.payment,
  }
}

export function toPlacedOrder(payload: unknown): PlacedOrder {
  const parsed = placedOrderSchema.parse(payload)
  return { ...parsed, pickup: dropUndefined(parsed.pickup) }
}
