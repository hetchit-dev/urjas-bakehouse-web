import { z } from 'zod'

import { SLUG_PATTERN } from './schemas'

/**
 * Validation for the standard-product admin form.
 *
 * ## The limits are the database's, read from it
 *
 * Every maximum below was taken from the live `products` table rather than
 * chosen. A form that accepts 6,000 characters into a 5,000-character column
 * produces a save failure the person typing cannot act on.
 *
 * | Column              | Live type            |
 * | ------------------- | -------------------- |
 * | `name`              | string(200)          |
 * | `slug`              | string(200), unique  |
 * | `shortDescription`  | string(300)          |
 * | `description`       | string(5000)         |
 * | `sku`               | string(64)           |
 * | `basePriceCents`    | integer 0–10,000,000 |
 * | `stock`             | integer 0–100,000    |
 * | `lowStockThreshold` | integer 0–100,000    |
 * | `ingredients`       | string(2000)         |
 * | `allergens`         | string(1000)         |
 * | `servingInfo`       | text                 |
 * | `seoTitle`          | string(200)          |
 * | `seoDescription`    | string(300)          |
 *
 * Note that most of the prose columns are VARCHAR rather than TEXT, contrary to
 * the provisioning script's intent — see CONFIGURATION_STATUS §6b. The form
 * matches what is actually there, not what was meant to be.
 *
 * ## Everything is a string until it is parsed
 *
 * Number inputs hand back strings, and an empty one hands back `""`, which
 * `Number()` turns into `0` — a silent way to price something at nothing. Each
 * numeric field is therefore validated as text with an explicit shape and only
 * then converted, so "give it a price" and "the price is zero" stay different
 * answers.
 */

const trimmedMax = (max: number, message: string) => z.string().trim().max(max, message)

/**
 * Money, entered in dollars and stored in cents.
 *
 * The regex runs before the conversion so that "12.999" is rejected rather than
 * quietly rounded — a third decimal place usually means a typo, and silently
 * turning it into $13.00 hides that. `Math.round` afterwards is still needed:
 * `Number('19.99') * 100` is `1998.9999999999998` in IEEE-754, and truncating
 * that would price the product a cent low.
 */
export const priceFieldSchema = z
  .string()
  .trim()
  .min(1, 'Give the product a price.')
  .regex(/^\d{1,6}(\.\d{1,2})?$/, 'Use a price like 12 or 12.50 — dollars, up to two decimals.')
  .transform((value) => Math.round(Number(value) * 100))
  .pipe(
    z
      .int()
      .min(0)
      .max(10_000_000, 'That price is implausibly large. Prices are in dollars, not cents.'),
  )

const wholeNumberField = (max: number, label: string) =>
  z
    .string()
    .trim()
    .regex(/^\d*$/, `${label} must be a whole number.`)
    .transform((value) => (value.length === 0 ? 0 : Number(value)))
    .pipe(z.int().min(0).max(max, `${label} cannot be more than ${max.toLocaleString('en-CA')}.`))

export const productFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Give the product a name.')
      .max(200, 'That name is too long — 200 characters at most.'),

    slug: z
      .string()
      .trim()
      .min(1, 'Give the product a web address.')
      .max(200, 'That address is too long — 200 characters at most.')
      .regex(SLUG_PATTERN, 'Use lowercase words joined by single hyphens, like "nutella-brownie".'),

    categoryId: z.string().trim().min(1, 'Choose a category.'),

    sku: trimmedMax(64, 'That SKU is too long — 64 characters at most.'),

    price: priceFieldSchema,

    shortDescription: trimmedMax(300, 'Keep the short description under 300 characters.'),
    description: trimmedMax(5000, 'Keep the description under 5,000 characters.'),

    trackInventory: z.boolean(),
    stock: wholeNumberField(100_000, 'Stock'),
    lowStockThreshold: wholeNumberField(100_000, 'The low-stock threshold'),

    ingredients: trimmedMax(2000, 'Keep the ingredients under 2,000 characters.'),
    allergens: trimmedMax(1000, 'Keep the allergen note under 1,000 characters.'),
    servingInfo: trimmedMax(2000, 'Keep the serving information under 2,000 characters.'),

    isFeatured: z.boolean(),
    isActive: z.boolean(),

    seoTitle: trimmedMax(200, 'Keep the SEO title under 200 characters.'),
    seoDescription: trimmedMax(300, 'Keep the SEO description under 300 characters.'),
  })
  /*
   * A threshold above the stock on hand means the product is born already
   * warning about itself, which trains people to ignore the warning. Only
   * checked when inventory is actually tracked — with tracking off, neither
   * number is used for anything.
   */
  .refine(
    (values) => !values.trackInventory || values.lowStockThreshold <= values.stock,
    {
      message:
        'The low-stock threshold is higher than the stock on hand, so this would be low from the moment it is saved.',
      path: ['lowStockThreshold'],
    },
  )

/** What the form holds while it is being filled in — every field a string or a boolean. */
export type ProductFormInput = z.input<typeof productFormSchema>

/** What comes out the other side, with the numbers converted. */
export type ProductFormValues = z.output<typeof productFormSchema>

/** Formats stored cents back into the dollars the price field expects. */
export function centsToPriceField(cents: number): string {
  return (cents / 100).toFixed(2)
}

/** A blank form: active, tracking stock, and nothing else assumed. */
export function emptyProductForm(categoryId = ''): ProductFormInput {
  return {
    name: '',
    slug: '',
    categoryId,
    sku: '',
    price: '',
    shortDescription: '',
    description: '',
    trackInventory: true,
    stock: '0',
    lowStockThreshold: '5',
    ingredients: '',
    allergens: '',
    servingInfo: '',
    isFeatured: false,
    isActive: true,
    seoTitle: '',
    seoDescription: '',
  }
}

/**
 * Fills the form from a stored product.
 *
 * Every optional column becomes `''` rather than `undefined`: an input whose
 * value flips between undefined and a string switches from uncontrolled to
 * controlled, and React only warns about that once, in development, in a
 * console nobody has open.
 */
export function productToFormInput(product: {
  name: string
  slug: string
  categoryId: string
  sku?: string
  priceCents: number
  shortDescription?: string
  description?: string
  trackInventory: boolean
  stock: number
  lowStockThreshold: number
  ingredients?: string
  allergens?: string
  servingInfo?: string
  isFeatured: boolean
  isActive: boolean
  seoTitle?: string
  seoDescription?: string
}): ProductFormInput {
  return {
    name: product.name,
    slug: product.slug,
    categoryId: product.categoryId,
    sku: product.sku ?? '',
    price: centsToPriceField(product.priceCents),
    shortDescription: product.shortDescription ?? '',
    description: product.description ?? '',
    trackInventory: product.trackInventory,
    stock: String(product.stock),
    lowStockThreshold: String(product.lowStockThreshold),
    ingredients: product.ingredients ?? '',
    allergens: product.allergens ?? '',
    servingInfo: product.servingInfo ?? '',
    isFeatured: product.isFeatured,
    isActive: product.isActive,
    seoTitle: product.seoTitle ?? '',
    seoDescription: product.seoDescription ?? '',
  }
}
