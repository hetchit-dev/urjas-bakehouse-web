import { z } from 'zod'

import { CAKE_WEIGHTS_GRAMS } from './types'
import type { CakeWeightGrams } from './types'
import { SLUG_PATTERN } from './schemas'

/**
 * Validation for the product admin form, standard and cake.
 *
 * ## The limits are the database's, read from it
 *
 * Every maximum below was taken from the live tables rather than chosen. A form
 * that accepts 6,000 characters into a 5,000-character column produces a save
 * failure the person typing cannot act on.
 *
 * | Column                        | Live type            |
 * | ----------------------------- | -------------------- |
 * | `products.name`               | string(200)          |
 * | `products.slug`               | string(200), unique  |
 * | `products.shortDescription`   | string(300)          |
 * | `products.description`        | string(5000)         |
 * | `products.sku`                | string(64)           |
 * | `products.basePriceCents`     | integer 0–10,000,000 |
 * | `products.stock`              | integer 0–100,000    |
 * | `products.ingredients`        | string(2000)         |
 * | `products.allergens`          | string(1000)         |
 * | `products.messageMaxLength`   | integer 0–200        |
 * | `product_variants.weightGrams`| enum of the 8 weights|
 * | `product_variants.priceCents` | integer 0–10,000,000 |
 * | `product_variants.stock`      | integer 0–100,000    |
 * | `product_flavours.priceDeltaCents` | integer ±10,000,000 |
 *
 * Most prose columns are VARCHAR rather than TEXT, contrary to the provisioning
 * script's intent — see CONFIGURATION_STATUS §6b. The form matches what is
 * actually there.
 *
 * ## Everything is a string until it is parsed
 *
 * Number inputs hand back strings, and an empty one hands back `""`, which
 * `Number()` turns into `0` — a silent way to price something at nothing. Each
 * numeric field is validated as text with an explicit shape and only then
 * converted, so "give it a price" and "the price is zero" stay different
 * answers.
 */

/* -------------------------------------------------------------------------- */
/*  Money                                                                     */
/* -------------------------------------------------------------------------- */

/** Dollars, as typed. Empty is allowed here and rejected per-field below. */
const PRICE_PATTERN = /^\d{1,6}(\.\d{1,2})?$/
const DELTA_PATTERN = /^-?\d{1,6}(\.\d{1,2})?$/

/**
 * Dollars to integer cents.
 *
 * `Math.round` is not optional: `Number('19.99') * 100` is `1998.9999999999998`
 * in IEEE-754, and truncating that prices the product a cent low.
 */
export function dollarsToCents(value: string): number {
  return Math.round(Number(value) * 100)
}

export function centsToPriceField(cents: number): string {
  return (cents / 100).toFixed(2)
}

/** Signed, for a flavour surcharge that may also be a discount. */
export function centsToDeltaField(cents: number): string {
  return cents === 0 ? '0' : (cents / 100).toFixed(2)
}

/* -------------------------------------------------------------------------- */
/*  Field pieces                                                              */
/* -------------------------------------------------------------------------- */

const trimmedMax = (max: number, message: string) => z.string().trim().max(max, message)

const wholeNumberField = (max: number, label: string) =>
  z
    .string()
    .trim()
    .regex(/^\d*$/, `${label} must be a whole number.`)
    .refine(
      (value) => value.length === 0 || Number(value) <= max,
      `${label} cannot be more than ${max.toLocaleString('en-CA')}.`,
    )

/**
 * One weight tier of a cake.
 *
 * Every one of the eight weights is present in the form whether or not the cake
 * offers it — `offered` is what turns a row into a `product_variants` row. That
 * is what "admin may enable only relevant weights" means in practice, and it
 * keeps the shape stable so React Hook Form is not rebuilding a field array as
 * boxes are ticked.
 */
export const variantFieldSchema = z.object({
  weightGrams: z.union([
    z.literal(500),
    z.literal(1000),
    z.literal(1500),
    z.literal(2000),
    z.literal(2500),
    z.literal(3000),
    z.literal(3500),
    z.literal(4000),
  ]),
  offered: z.boolean(),
  price: z.string().trim(),
  sku: trimmedMax(64, 'That SKU is too long — 64 characters at most.'),
  stock: wholeNumberField(100_000, 'Stock'),
  isActive: z.boolean(),
  /** The existing row's id, so a save updates rather than replaces. */
  variantId: z.string(),
})

/** One flavour offered by this cake, with its own surcharge. */
export const flavourFieldSchema = z.object({
  flavourId: z.string(),
  offered: z.boolean(),
  priceDelta: z.string().trim(),
  isDefault: z.boolean(),
  isActive: z.boolean(),
  /** The existing join row's id, so a save updates rather than replaces. */
  productFlavourId: z.string(),
})

/* -------------------------------------------------------------------------- */
/*  The form                                                                  */
/* -------------------------------------------------------------------------- */

const baseProductSchema = z.object({
  type: z.enum(['standard', 'cake']),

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

  /** Standard products only. A cake's price comes from its weights. */
  price: z.string().trim(),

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

  /** Cakes only. A brownie has nowhere to pipe a message. */
  allowsMessage: z.boolean(),
  messageMaxLength: wholeNumberField(200, 'The message length'),

  variants: z.array(variantFieldSchema),
  flavours: z.array(flavourFieldSchema),
})

export type ProductFormInput = z.input<typeof baseProductSchema>

/**
 * Cross-field rules.
 *
 * Kept in one `superRefine` rather than spread across the fields because every
 * one of them depends on `type`, and a rule that reads "only when this is a
 * cake" cannot live on the field it constrains.
 */
export const productFormSchema = baseProductSchema
  .superRefine((values, ctx) => {
    if (values.type === 'standard') {
      if (values.price.length === 0) {
        ctx.addIssue({ code: 'custom', path: ['price'], message: 'Give the product a price.' })
      } else if (!PRICE_PATTERN.test(values.price)) {
        ctx.addIssue({
          code: 'custom',
          path: ['price'],
          message: 'Use a price like 12 or 12.50 — dollars, up to two decimals.',
        })
      }

      /*
       * A threshold above the stock on hand means the product is born already
       * warning about itself, which trains people to ignore the warning. Only
       * checked when inventory is tracked; otherwise neither number is used.
       */
      if (
        values.trackInventory &&
        Number(values.lowStockThreshold || '0') > Number(values.stock || '0')
      ) {
        ctx.addIssue({
          code: 'custom',
          path: ['lowStockThreshold'],
          message:
            'The low-stock threshold is higher than the stock on hand, so this would be low from the moment it is saved.',
        })
      }
      return
    }

    /* ---- Cake ---- */

    const offered = values.variants.filter((variant) => variant.offered)

    if (offered.length === 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['variants'],
        message: 'Choose at least one weight. A cake with no weights has no price.',
      })
    }

    if (offered.length > 0 && !offered.some((variant) => variant.isActive)) {
      ctx.addIssue({
        code: 'custom',
        path: ['variants'],
        message: 'At least one weight has to be available, or nobody can order this cake.',
      })
    }

    for (const [index, variant] of values.variants.entries()) {
      if (!variant.offered) continue

      if (variant.price.length === 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['variants', index, 'price'],
          message: 'Give this weight a price.',
        })
      } else if (!PRICE_PATTERN.test(variant.price)) {
        ctx.addIssue({
          code: 'custom',
          path: ['variants', index, 'price'],
          message: 'Use a price like 48 or 48.50.',
        })
      }
    }

    const offeredFlavours = values.flavours.filter((flavour) => flavour.offered)

    for (const [index, flavour] of values.flavours.entries()) {
      if (!flavour.offered) continue
      if (flavour.priceDelta.length === 0) continue

      if (!DELTA_PATTERN.test(flavour.priceDelta)) {
        ctx.addIssue({
          code: 'custom',
          path: ['flavours', index, 'priceDelta'],
          message: 'Use an amount like 4, 4.50 or -2.',
        })
      }
    }

    /*
     * Exactly one default, and only when there is a choice to default to. The
     * storefront preselects it; two defaults would make the preselection
     * arbitrary, and none would leave the configurator opening on nothing.
     */
    const defaults = offeredFlavours.filter((flavour) => flavour.isDefault)
    if (offeredFlavours.length > 0 && defaults.length !== 1) {
      ctx.addIssue({
        code: 'custom',
        path: ['flavours'],
        message:
          defaults.length === 0
            ? 'Choose which flavour is offered first.'
            : 'Only one flavour can be the one offered first.',
      })
    }

    if (values.allowsMessage && Number(values.messageMaxLength || '0') === 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['messageMaxLength'],
        message: 'A message needs a length the bakehouse can actually pipe.',
      })
    }
  })
  /*
   * Conversion happens once, after validation, so nothing downstream has to
   * remember which fields are strings that look like numbers.
   */
  .transform((values) => ({
    ...values,
    priceCents: values.price.length > 0 ? dollarsToCents(values.price) : 0,
    stockCount: Number(values.stock || '0'),
    lowStockCount: Number(values.lowStockThreshold || '0'),
    messageLength: Number(values.messageMaxLength || '0'),

    offeredVariants: values.variants
      .filter((variant) => variant.offered)
      .map((variant) => ({
        variantId: variant.variantId,
        weightGrams: variant.weightGrams,
        priceCents: dollarsToCents(variant.price),
        sku: variant.sku,
        stock: Number(variant.stock || '0'),
        isActive: variant.isActive,
      })),

    offeredFlavours: values.flavours
      .filter((flavour) => flavour.offered)
      .map((flavour) => ({
        productFlavourId: flavour.productFlavourId,
        flavourId: flavour.flavourId,
        priceDeltaCents:
          flavour.priceDelta.length > 0 ? dollarsToCents(flavour.priceDelta) : 0,
        isDefault: flavour.isDefault,
        isActive: flavour.isActive,
      })),
  }))

export type ProductFormValues = z.output<typeof productFormSchema>
export type VariantInput = ProductFormValues['offeredVariants'][number]
export type FlavourInput = ProductFormValues['offeredFlavours'][number]

/* -------------------------------------------------------------------------- */
/*  Defaults                                                                  */
/* -------------------------------------------------------------------------- */

/** All eight weights, none offered. The cake picks its own subset. */
export function emptyVariantRows(): ProductFormInput['variants'] {
  return CAKE_WEIGHTS_GRAMS.map((weightGrams) => ({
    weightGrams,
    offered: false,
    price: '',
    sku: '',
    stock: '0',
    isActive: true,
    variantId: '',
  }))
}

/** One row per flavour in the library, none offered. */
export function emptyFlavourRows(
  library: readonly { id: string }[] = [],
): ProductFormInput['flavours'] {
  return library.map((flavour) => ({
    flavourId: flavour.id,
    offered: false,
    priceDelta: '0',
    isDefault: false,
    isActive: true,
    productFlavourId: '',
  }))
}

export function emptyProductForm(
  categoryId = '',
  flavourLibrary: readonly { id: string }[] = [],
): ProductFormInput {
  return {
    type: 'standard',
    name: '',
    slug: '',
    categoryId,
    sku: '',
    price: '',
    shortDescription: '',
    description: '',
    trackInventory: true,
    stock: '0',
    /*
     * Zero, not a helpful-looking 5. A new product starts with no stock, and a
     * threshold above the stock on hand trips the form's own rule — so a
     * friendlier-looking default would make the very first save fail with a
     * complaint about a number nobody had touched.
     */
    lowStockThreshold: '0',
    ingredients: '',
    allergens: '',
    servingInfo: '',
    isFeatured: false,
    isActive: true,
    seoTitle: '',
    seoDescription: '',
    allowsMessage: false,
    messageMaxLength: '40',
    variants: emptyVariantRows(),
    flavours: emptyFlavourRows(flavourLibrary),
  }
}

/**
 * Fills the form from stored rows.
 *
 * Takes the raw `product_variants` and `product_flavours` rows rather than the
 * storefront's resolved shapes, because the admin has to see what a customer
 * does not: a weight that exists but is switched off, a flavour pairing that is
 * currently inactive. The storefront mappers drop both, correctly.
 *
 * Every optional column becomes `''` rather than `undefined`: an input whose
 * value flips between undefined and a string switches from uncontrolled to
 * controlled, and React only warns about that once, in a console nobody has
 * open.
 *
 * The flavour rows are built from the **whole library**, not from the pairings,
 * so every flavour the bakehouse makes appears with a tick box. That is what
 * makes "this cake offers these three" an edit rather than a search.
 */
export function productToFormInput(
  product: {
    type: 'standard' | 'cake'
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
    allowsMessage?: boolean
    messageMaxLength?: number
  },
  related: {
    variants?: readonly {
      id: string
      weightGrams: CakeWeightGrams
      priceCents: number
      sku?: string
      stock: number
      isActive: boolean
    }[]
    flavourLibrary?: readonly { id: string }[]
    productFlavours?: readonly {
      id: string
      flavourId: string
      priceDeltaCents: number
      isDefault: boolean
      isActive: boolean
    }[]
  } = {},
): ProductFormInput {
  const byWeight = new Map((related.variants ?? []).map((variant) => [variant.weightGrams, variant]))
  const byFlavour = new Map(
    (related.productFlavours ?? []).map((link) => [link.flavourId, link]),
  )

  return {
    type: product.type,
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
    allowsMessage: product.allowsMessage ?? false,
    messageMaxLength: String(product.messageMaxLength ?? 40),

    variants: CAKE_WEIGHTS_GRAMS.map((weightGrams) => {
      const existing = byWeight.get(weightGrams)

      return {
        weightGrams,
        offered: existing !== undefined,
        price: existing ? centsToPriceField(existing.priceCents) : '',
        sku: existing?.sku ?? '',
        stock: String(existing?.stock ?? 0),
        isActive: existing?.isActive ?? true,
        variantId: existing?.id ?? '',
      }
    }),

    flavours: (related.flavourLibrary ?? []).map((flavour) => {
      const link = byFlavour.get(flavour.id)

      return {
        flavourId: flavour.id,
        offered: link !== undefined,
        priceDelta: link ? centsToDeltaField(link.priceDeltaCents) : '0',
        isDefault: link?.isDefault ?? false,
        isActive: link?.isActive ?? true,
        productFlavourId: link?.id ?? '',
      }
    }),
  }
}
