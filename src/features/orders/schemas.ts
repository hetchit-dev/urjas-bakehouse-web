import { z } from 'zod'

import { optionalColumn, optionalText, withDefault } from '@/lib/schema/appwriteColumns'

import { ORDER_STATUSES, PAYMENT_STATUSES } from './types'
import type { Order, OrderItem, OrderSummary } from './types'

/**
 * Validation and mapping for order rows.
 *
 * Parsed rather than cast, for the same reason the catalogue is: a row that no
 * longer matches — a column renamed, an enum extended — should fail here, at
 * the boundary, with a message naming the field. A cast would push the failure
 * into a component and surface it as `undefined` somewhere in the middle of a
 * receipt.
 *
 * Every optional and defaulted column goes through the shared helpers in
 * `lib/schema/appwriteColumns`, which tolerate the `null` Appwrite returns for a
 * column that was never written. Zod's own `.optional()` and `.default()` do
 * not, and using them here would mean the first order ever created failed to
 * parse if any optional column were left unset — on a receipt, which is the
 * worst possible page for that.
 */

const rowSchema = z.object({
  $id: z.string(),
  $createdAt: z.string(),
  $updatedAt: z.string(),
})

const centsSchema = z.int().min(0).max(10_000_000)

export const orderRowSchema = rowSchema.extend({
  orderNumber: z.string().min(1).max(32),
  userId: optionalText(64),
  email: z.string().max(320),
  firstName: z.string().min(1).max(100),
  lastName: optionalText(100),
  phone: withDefault(z.string().max(32), ''),
  status: withDefault(z.enum(ORDER_STATUSES), 'pending_payment'),
  paymentStatus: withDefault(z.enum(PAYMENT_STATUSES), 'unpaid'),
  paymentMethod: optionalColumn(z.enum(['stripe', 'pay_at_pickup'])),
  subtotalCents: centsSchema,
  pickupFeeCents: withDefault(centsSchema, 0),
  taxCents: withDefault(centsSchema, 0),
  discountCents: withDefault(centsSchema, 0),
  totalCents: centsSchema,
  currency: withDefault(z.string().length(3), 'CAD'),
  itemCount: withDefault(z.int().min(0).max(10_000), 0),
  pickupDate: z.string(),
  pickupWindow: optionalText(64),
  pickupLocation: optionalText(300),
  customerNote: optionalText(2000),
  confirmedAt: optionalText(64),
  readyAt: optionalText(64),
  completedAt: optionalText(64),
  cancelledAt: optionalText(64),
})

export const orderItemRowSchema = rowSchema.extend({
  orderId: z.string().min(1).max(64),
  productId: z.string().min(1).max(64),
  productName: z.string().min(1).max(200),
  productSlug: optionalText(200),
  sku: optionalText(64),
  imageFileId: optionalText(64),
  type: withDefault(z.enum(['standard', 'cake']), 'standard'),
  variantLabel: optionalText(64),
  weightGrams: optionalColumn(z.int().min(0).max(10_000)),
  flavourLabel: optionalText(64),
  message: optionalText(200),
  unitPriceCents: centsSchema,
  quantity: z.int().min(1).max(1000),
  lineTotalCents: centsSchema,
  // Position on the receipt, written at creation. Rows without it — there are
  // none, but the column is defaulted rather than required — sort to the top
  // together, which is no worse than the unordered read this replaced.
  lineNumber: withDefault(z.int().min(0).max(1000), 0),
})

export function toOrderSummary(row: unknown): OrderSummary {
  const parsed = orderRowSchema.parse(row)

  return {
    id: parsed.$id,
    orderNumber: parsed.orderNumber,
    status: parsed.status,
    paymentStatus: parsed.paymentStatus,
    totalCents: parsed.totalCents,
    currency: parsed.currency,
    itemCount: parsed.itemCount,
    pickupDate: parsed.pickupDate,
    ...(parsed.pickupWindow !== undefined ? { pickupWindow: parsed.pickupWindow } : {}),
    placedAt: parsed.$createdAt,
  }
}

export function toOrderItem(row: unknown): OrderItem {
  const parsed = orderItemRowSchema.parse(row)

  return {
    id: parsed.$id,
    orderId: parsed.orderId,
    productId: parsed.productId,
    productName: parsed.productName,
    ...(parsed.productSlug !== undefined ? { productSlug: parsed.productSlug } : {}),
    ...(parsed.sku !== undefined ? { sku: parsed.sku } : {}),
    ...(parsed.imageFileId !== undefined ? { imageFileId: parsed.imageFileId } : {}),
    type: parsed.type,
    ...(parsed.variantLabel !== undefined ? { variantLabel: parsed.variantLabel } : {}),
    ...(parsed.weightGrams !== undefined ? { weightGrams: parsed.weightGrams } : {}),
    ...(parsed.flavourLabel !== undefined ? { flavourLabel: parsed.flavourLabel } : {}),
    ...(parsed.message !== undefined ? { message: parsed.message } : {}),
    unitPriceCents: parsed.unitPriceCents,
    quantity: parsed.quantity,
    lineTotalCents: parsed.lineTotalCents,
    lineNumber: parsed.lineNumber,
  }
}

export function toOrder(row: unknown, items: readonly OrderItem[] = []): Order {
  const parsed = orderRowSchema.parse(row)

  return {
    ...toOrderSummary(row),
    email: parsed.email,
    firstName: parsed.firstName,
    ...(parsed.lastName !== undefined ? { lastName: parsed.lastName } : {}),
    phone: parsed.phone,
    ...(parsed.paymentMethod !== undefined ? { paymentMethod: parsed.paymentMethod } : {}),
    subtotalCents: parsed.subtotalCents,
    pickupFeeCents: parsed.pickupFeeCents,
    taxCents: parsed.taxCents,
    discountCents: parsed.discountCents,
    ...(parsed.pickupLocation !== undefined ? { pickupLocation: parsed.pickupLocation } : {}),
    ...(parsed.customerNote !== undefined ? { customerNote: parsed.customerNote } : {}),
    ...(parsed.confirmedAt !== undefined ? { confirmedAt: parsed.confirmedAt } : {}),
    ...(parsed.readyAt !== undefined ? { readyAt: parsed.readyAt } : {}),
    ...(parsed.completedAt !== undefined ? { completedAt: parsed.completedAt } : {}),
    ...(parsed.cancelledAt !== undefined ? { cancelledAt: parsed.cancelledAt } : {}),
    items,
  }
}
