import { z } from 'zod'

import { cakeWeightSchema } from '@/features/products/schemas'

/**
 * The persisted cart, validated on every read.
 *
 * localStorage is not a trusted store. Its contents survive across deploys,
 * can be hand-edited, and may have been written by a version of this app whose
 * shape no longer exists. Parsing it with zod rather than casting it means a
 * cart that no longer fits is *rejected*, not rendered — the failure mode is an
 * empty cart, which is recoverable, instead of a crash halfway down the page or
 * a line with `undefined × NaN`.
 */

export const CART_STORAGE_KEY = 'urjas-bakehouse:cart'

/**
 * Bumped whenever the persisted shape changes incompatibly.
 *
 * A stored cart with a different version is discarded rather than migrated.
 * That is the right trade for a cart: the data is worth seconds of the
 * customer's time to rebuild, and a migration bug would corrupt an order.
 * Order history, where the data is irreplaceable, gets migrations instead.
 */
export const CART_SCHEMA_VERSION = 1

const cartLineOptionsSchema = z.object({
  variantId: z.string().max(64).optional(),
  weightGrams: cakeWeightSchema.optional(),
  flavourId: z.string().max(64).optional(),
  flavourName: z.string().max(128).optional(),
  message: z.string().max(200).optional(),
})

export const cartLineSchema = z.object({
  id: z.string().min(1).max(512),
  productId: z.string().min(1).max(64),
  slug: z.string().min(1).max(200),
  name: z.string().min(1).max(200),
  type: z.enum(['standard', 'cake']),
  quantity: z.int().min(1).max(99),
  unitPriceCents: z.int().min(0).max(10_000_000),
  currency: z.string().length(3),
  imageFileId: z.string().max(64).optional(),
  imageAlt: z.string().max(300),
  options: cartLineOptionsSchema.default({}),
  addedAt: z.string().min(1).max(64),
})

export const persistedCartSchema = z.object({
  version: z.literal(CART_SCHEMA_VERSION),
  lines: z.array(cartLineSchema).max(100),
})

export type PersistedCart = z.infer<typeof persistedCartSchema>
