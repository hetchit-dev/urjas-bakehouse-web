import { z } from 'zod'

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
 */

const rowSchema = z.object({
  $id: z.string(),
  $createdAt: z.string(),
  $updatedAt: z.string(),
})

/** Treats Appwrite's empty string for an unset column as absent. */
const optionalText = (max: number) =>
  z
    .string()
    .max(max)
    .optional()
    .transform((value) => (value === undefined || value.length === 0 ? undefined : value))

const centsSchema = z.int().min(0).max(10_000_000)

export const orderRowSchema = rowSchema.extend({
  orderNumber: z.string().min(1).max(32),
  userId: optionalText(64),
  email: z.string().max(320),
  firstName: z.string().min(1).max(100),
  lastName: optionalText(100),
  phone: z.string().max(32).default(''),
  status: z.enum(ORDER_STATUSES).default('pending_payment'),
  paymentStatus: z.enum(PAYMENT_STATUSES).default('unpaid'),
  paymentMethod: z.enum(['stripe', 'pay_at_pickup']).optional(),
  subtotalCents: centsSchema,
  pickupFeeCents: centsSchema.default(0),
  taxCents: centsSchema.default(0),
  discountCents: centsSchema.default(0),
  totalCents: centsSchema,
  currency: z.string().length(3).default('CAD'),
  itemCount: z.int().min(0).max(10_000).default(0),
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
  imageFileId: optionalText(64),
  type: z.enum(['standard', 'cake']).default('standard'),
  variantLabel: optionalText(64),
  weightGrams: z.int().min(0).max(10_000).optional(),
  flavourLabel: optionalText(64),
  message: optionalText(200),
  unitPriceCents: centsSchema,
  quantity: z.int().min(1).max(1000),
  lineTotalCents: centsSchema,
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
    ...(parsed.imageFileId !== undefined ? { imageFileId: parsed.imageFileId } : {}),
    type: parsed.type,
    ...(parsed.variantLabel !== undefined ? { variantLabel: parsed.variantLabel } : {}),
    ...(parsed.weightGrams !== undefined ? { weightGrams: parsed.weightGrams } : {}),
    ...(parsed.flavourLabel !== undefined ? { flavourLabel: parsed.flavourLabel } : {}),
    ...(parsed.message !== undefined ? { message: parsed.message } : {}),
    unitPriceCents: parsed.unitPriceCents,
    quantity: parsed.quantity,
    lineTotalCents: parsed.lineTotalCents,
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
