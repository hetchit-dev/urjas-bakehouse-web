import { z } from 'zod'

import { CAKE_WEIGHTS_GRAMS } from './types'
import type {
  CakeFlavour,
  Category,
  Product,
  ProductFlavour,
  ProductImage,
  ProductSummary,
  ProductVariant,
  ResolvedFlavour,
} from './types'

/**
 * Runtime validation for catalogue rows, plus the mappers that turn an Appwrite
 * row into a domain object.
 *
 * Why validate data we control: an Appwrite table is schemaless from
 * TypeScript's point of view. `getRow()` returns `any`-shaped data, so without
 * a parse step a missing attribute becomes `undefined` deep inside a component
 * and surfaces as a blank price or a crash in a `.map()`. Parsing at the
 * boundary means a malformed row fails once, loudly, with the field named.
 *
 * These same schemas back the admin forms later, so a product that cannot be
 * rendered cannot be saved either.
 */

/* -------------------------------------------------------------------------- */
/*  Primitives                                                                */
/* -------------------------------------------------------------------------- */

/**
 * Money. Integer cents, never negative, capped at $100,000 to catch a misplaced
 * decimal before it reaches a customer.
 */
export const centsSchema = z
  .int('Amount must be a whole number of cents')
  .min(0, 'Amount cannot be negative')
  .max(10_000_000, 'Amount is implausibly large — is it in cents?')

/** A price adjustment, which may reduce the price. */
export const priceDeltaSchema = z
  .int('Adjustment must be a whole number of cents')
  .min(-10_000_000)
  .max(10_000_000)

/** Lowercase words joined by single hyphens. Shared with the admin forms. */
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export const slugSchema = z
  .string()
  .min(1)
  .max(200)
  .regex(SLUG_PATTERN, 'Use lowercase words separated by single hyphens')

export const productTypeSchema = z.enum(['standard', 'cake'])
export const availabilitySchema = z.enum(['in_stock', 'low_stock', 'sold_out'])
export const badgeSchema = z.enum([
  'best_seller',
  'eggless',
  'handmade',
  'no_preservatives',
  'pickup_only',
])
export const dietaryTagSchema = z.enum([
  'eggless',
  'nut_free',
  'gluten_free',
  'vegetarian',
  'contains_nuts',
  'contains_dairy',
])

/**
 * One of the eight weights the bakehouse produces.
 *
 * Built from `CAKE_WEIGHTS_GRAMS` rather than restating the list, so the
 * vocabulary has exactly one definition and the inferred type stays a union of
 * literals rather than widening to `number`.
 *
 * The string coercion is deliberate: `weightGrams` is an Appwrite **enum**
 * column, which constrains the value at the database — an accidental 1,750g
 * cake cannot be saved — but enum values are stored as strings. The domain
 * works in numbers, so a row's `"1000"` becomes `1000` here, at the boundary.
 */
export const cakeWeightSchema = z.preprocess(
  (value) => (typeof value === 'string' ? Number(value) : value),
  z.literal(CAKE_WEIGHTS_GRAMS),
)

/** Fields Appwrite adds to every row. */
const rowSchema = z.object({
  $id: z.string(),
  $createdAt: z.string(),
  $updatedAt: z.string(),
})

/**
 * Treats an empty string as absent.
 *
 * Appwrite returns `""` for a string column written as empty, and **`null`**
 * for one that was never written at all — which is every optional column on a
 * row created by hand in the console. Both mean "no value" here.
 */
const optionalText = (max: number) =>
  z
    .string()
    .max(max)
    .nullish()
    .transform((value) =>
      value === undefined || value === null || value.length === 0 ? undefined : value,
    )

/**
 * A column with a fallback, tolerant of Appwrite's `null`.
 *
 * `.default()` on its own is not enough. Zod applies a default only when the
 * input is `undefined`, but Appwrite sends `null` for a column that has no
 * value — and the live tables were provisioned without column-level defaults,
 * so `sortOrder` and `isActive` really do arrive as `null` on any row the admin
 * panel did not write. Without this, one unset checkbox makes the whole
 * catalogue throw at the parse boundary rather than rendering.
 */
const withDefault = <T extends z.ZodType>(schema: T, fallback: z.infer<T>) =>
  schema
    .nullish()
    .transform((value): z.infer<T> =>
      value === undefined || value === null ? fallback : (value as z.infer<T>),
    )

/* -------------------------------------------------------------------------- */
/*  Row schemas                                                               */
/* -------------------------------------------------------------------------- */

export const categoryRowSchema = rowSchema.extend({
  name: z.string().min(1).max(128),
  slug: slugSchema,
  description: optionalText(500),
  imageFileId: optionalText(64),
  imageAlt: withDefault(z.string().max(300), ''),
  sortOrder: withDefault(z.int(), 0),
  isActive: withDefault(z.boolean(), true),
})

export const productRowSchema = rowSchema.extend({
  name: z.string().min(1).max(200),
  slug: slugSchema,
  shortDescription: optionalText(300),
  description: optionalText(5000),
  categoryId: z.string().min(1).max(64),
  categoryName: withDefault(z.string().max(128), ''),
  categorySlug: withDefault(z.string().max(128), ''),
  type: withDefault(productTypeSchema, 'standard'),
  basePriceCents: centsSchema,
  compareAtPriceCents: centsSchema.optional(),
  currency: withDefault(z.string().length(3), 'CAD'),
  sku: optionalText(64),
  stock: withDefault(z.int().min(0), 0),
  lowStockThreshold: withDefault(z.int().min(0), 5),
  trackInventory: withDefault(z.boolean(), true),
  badges: withDefault(z.array(badgeSchema), []),
  dietaryTags: withDefault(z.array(dietaryTagSchema), []),
  ingredients: optionalText(2000),
  allergens: optionalText(1000),
  servingInfo: optionalText(1000),
  storageInfo: optionalText(1000),
  pickupInfo: optionalText(1000),
  isActive: withDefault(z.boolean(), true),
  allowsMessage: withDefault(z.boolean(), false),
  messageMaxLength: withDefault(z.int().min(0).max(200), 40),
  isFeatured: withDefault(z.boolean(), false),
  isBestSeller: withDefault(z.boolean(), false),
  sortOrder: withDefault(z.int(), 0),
  seoTitle: optionalText(200),
  seoDescription: optionalText(300),
})

export const productImageRowSchema = rowSchema.extend({
  productId: z.string().min(1).max(64),
  fileId: z.string().min(1).max(64),
  // Not optional. An image without a description is inaccessible, and the
  // product name is a poor substitute for one.
  alt: z.string().min(1, 'Alt text is required').max(300),
  sortOrder: withDefault(z.int(), 0),
  isPrimary: withDefault(z.boolean(), false),
})

export const cakeFlavourRowSchema = rowSchema.extend({
  name: z.string().min(1).max(64),
  slug: slugSchema,
  description: optionalText(300),
  isActive: withDefault(z.boolean(), true),
  sortOrder: withDefault(z.int(), 0),
})

export const productFlavourRowSchema = rowSchema.extend({
  productId: z.string().min(1).max(64),
  flavourId: z.string().min(1).max(64),
  priceDeltaCents: withDefault(priceDeltaSchema, 0),
  isDefault: withDefault(z.boolean(), false),
  isActive: withDefault(z.boolean(), true),
  sortOrder: withDefault(z.int(), 0),
})

export const productVariantRowSchema = rowSchema.extend({
  productId: z.string().min(1).max(64),
  weightGrams: cakeWeightSchema,
  priceCents: centsSchema,
  sku: optionalText(64),
  stock: withDefault(z.int().min(0), 0),
  isActive: withDefault(z.boolean(), true),
  sortOrder: withDefault(z.int(), 0),
})

export type CategoryRow = z.infer<typeof categoryRowSchema>
export type ProductRow = z.infer<typeof productRowSchema>
export type ProductImageRow = z.infer<typeof productImageRowSchema>
export type CakeFlavourRow = z.infer<typeof cakeFlavourRowSchema>
export type ProductFlavourRow = z.infer<typeof productFlavourRowSchema>
export type ProductVariantRow = z.infer<typeof productVariantRowSchema>

/* -------------------------------------------------------------------------- */
/*  Derived values                                                            */
/* -------------------------------------------------------------------------- */

/**
 * Works out whether a product can be bought right now.
 *
 * A cake is available when any active variant has stock; a standard product
 * when its own stock is positive. Untracked inventory is always available.
 */
export function deriveAvailability(
  product: Pick<ProductRow, 'type' | 'stock' | 'lowStockThreshold' | 'trackInventory'>,
  variants: readonly ProductVariant[] = [],
): ProductSummary['availability'] {
  if (!product.trackInventory) return 'in_stock'

  if (product.type === 'cake') {
    const active = variants.filter((variant) => variant.isActive)
    const total = active.reduce((sum, variant) => sum + variant.stock, 0)
    if (active.length === 0 || total === 0) return 'sold_out'
    return total <= product.lowStockThreshold ? 'low_stock' : 'in_stock'
  }

  if (product.stock === 0) return 'sold_out'
  return product.stock <= product.lowStockThreshold ? 'low_stock' : 'in_stock'
}

/**
 * The price shown in a listing.
 *
 * For a cake this is the cheapest active variant, rendered as "From $48.00".
 * Variant prices are independent, so this is a `min`, never a calculation.
 */
export function deriveDisplayPriceCents(
  product: Pick<ProductRow, 'type' | 'basePriceCents'>,
  variants: readonly ProductVariant[] = [],
): number {
  if (product.type !== 'cake') return product.basePriceCents

  const activePrices = variants.filter((v) => v.isActive).map((v) => v.priceCents)
  return activePrices.length > 0 ? Math.min(...activePrices) : product.basePriceCents
}

/**
 * The total for one cake line, in cents.
 *
 * The single place this arithmetic exists. The product page, the cart, the
 * checkout summary and the server-side `create-order` function all call it, so
 * the number a customer sees and the number they are charged cannot drift.
 */
export function calculateCakeLinePriceCents(
  variant: Pick<ProductVariant, 'priceCents'>,
  flavour: Pick<ResolvedFlavour, 'priceDeltaCents'> | undefined,
  quantity: number,
): number {
  const unit = variant.priceCents + (flavour?.priceDeltaCents ?? 0)
  return Math.max(0, unit) * quantity
}

/* -------------------------------------------------------------------------- */
/*  Mappers: Appwrite row → domain object                                     */
/* -------------------------------------------------------------------------- */

export function toCategory(row: unknown): Category {
  const parsed = categoryRowSchema.parse(row)
  return {
    id: parsed.$id,
    name: parsed.name,
    slug: parsed.slug,
    ...(parsed.description !== undefined ? { description: parsed.description } : {}),
    ...(parsed.imageFileId !== undefined ? { imageFileId: parsed.imageFileId } : {}),
    imageAlt: parsed.imageAlt.length > 0 ? parsed.imageAlt : `${parsed.name} from Urja's Bakehouse`,
    sortOrder: parsed.sortOrder,
    isActive: parsed.isActive,
  }
}

export function toProductImage(row: unknown): ProductImage {
  const parsed = productImageRowSchema.parse(row)
  return {
    id: parsed.$id,
    productId: parsed.productId,
    fileId: parsed.fileId,
    alt: parsed.alt,
    sortOrder: parsed.sortOrder,
    isPrimary: parsed.isPrimary,
  }
}

export function toCakeFlavour(row: unknown): CakeFlavour {
  const parsed = cakeFlavourRowSchema.parse(row)
  return {
    id: parsed.$id,
    name: parsed.name,
    slug: parsed.slug,
    ...(parsed.description !== undefined ? { description: parsed.description } : {}),
    isActive: parsed.isActive,
    sortOrder: parsed.sortOrder,
  }
}

export function toProductFlavour(row: unknown): ProductFlavour {
  const parsed = productFlavourRowSchema.parse(row)
  return {
    id: parsed.$id,
    productId: parsed.productId,
    flavourId: parsed.flavourId,
    priceDeltaCents: parsed.priceDeltaCents,
    isDefault: parsed.isDefault,
    isActive: parsed.isActive,
    sortOrder: parsed.sortOrder,
  }
}

export function toProductVariant(row: unknown): ProductVariant {
  const parsed = productVariantRowSchema.parse(row)
  return {
    id: parsed.$id,
    productId: parsed.productId,
    weightGrams: parsed.weightGrams,
    priceCents: parsed.priceCents,
    ...(parsed.sku !== undefined ? { sku: parsed.sku } : {}),
    stock: parsed.stock,
    isActive: parsed.isActive,
    sortOrder: parsed.sortOrder,
  }
}

/** Joins a product-flavour link to its library entry for rendering. */
export function resolveFlavour(
  link: ProductFlavour,
  flavour: CakeFlavour,
): ResolvedFlavour {
  return {
    productFlavourId: link.id,
    flavourId: flavour.id,
    name: flavour.name,
    slug: flavour.slug,
    ...(flavour.description !== undefined ? { description: flavour.description } : {}),
    priceDeltaCents: link.priceDeltaCents,
    isDefault: link.isDefault,
  }
}

export function toProductSummary(
  row: unknown,
  options: { variants?: readonly ProductVariant[]; primaryImage?: ProductImage } = {},
): ProductSummary {
  const parsed = productRowSchema.parse(row)
  const variants = options.variants ?? []

  return {
    id: parsed.$id,
    slug: parsed.slug,
    name: parsed.name,
    ...(parsed.shortDescription !== undefined
      ? { shortDescription: parsed.shortDescription }
      : {}),
    categoryId: parsed.categoryId,
    categoryName: parsed.categoryName,
    categorySlug: parsed.categorySlug,
    type: parsed.type,
    priceCents: deriveDisplayPriceCents(parsed, variants),
    ...(parsed.compareAtPriceCents !== undefined
      ? { compareAtPriceCents: parsed.compareAtPriceCents }
      : {}),
    currency: parsed.currency,
    availability: deriveAvailability(parsed, variants),
    badges: parsed.badges,
    dietaryTags: parsed.dietaryTags,
    ...(options.primaryImage ? { imageFileId: options.primaryImage.fileId } : {}),
    imageAlt: options.primaryImage?.alt ?? parsed.name,
    isFeatured: parsed.isFeatured,
    isBestSeller: parsed.isBestSeller,
    sortOrder: parsed.sortOrder,
    createdAt: parsed.$createdAt,
  }
}

export function toProduct(
  row: unknown,
  related: {
    images?: readonly ProductImage[]
    variants?: readonly ProductVariant[]
    flavours?: readonly ResolvedFlavour[]
  } = {},
): Product {
  const parsed = productRowSchema.parse(row)
  const images = [...(related.images ?? [])].sort((a, b) => a.sortOrder - b.sortOrder)
  const variants = [...(related.variants ?? [])].sort((a, b) => a.weightGrams - b.weightGrams)
  const primaryImage = images.find((image) => image.isPrimary) ?? images[0]

  return {
    ...toProductSummary(row, {
      variants,
      ...(primaryImage ? { primaryImage } : {}),
    }),
    ...(parsed.description !== undefined ? { description: parsed.description } : {}),
    ...(parsed.sku !== undefined ? { sku: parsed.sku } : {}),
    stock: parsed.stock,
    lowStockThreshold: parsed.lowStockThreshold,
    trackInventory: parsed.trackInventory,
    ...(parsed.ingredients !== undefined ? { ingredients: parsed.ingredients } : {}),
    ...(parsed.allergens !== undefined ? { allergens: parsed.allergens } : {}),
    ...(parsed.servingInfo !== undefined ? { servingInfo: parsed.servingInfo } : {}),
    ...(parsed.storageInfo !== undefined ? { storageInfo: parsed.storageInfo } : {}),
    ...(parsed.pickupInfo !== undefined ? { pickupInfo: parsed.pickupInfo } : {}),
    isActive: parsed.isActive,
    allowsMessage: parsed.allowsMessage,
    messageMaxLength: parsed.messageMaxLength,
    ...(parsed.seoTitle !== undefined ? { seoTitle: parsed.seoTitle } : {}),
    ...(parsed.seoDescription !== undefined ? { seoDescription: parsed.seoDescription } : {}),
    images,
    variants,
    flavours: [...(related.flavours ?? [])].sort(
      (a, b) => Number(b.isDefault) - Number(a.isDefault),
    ),
  }
}
