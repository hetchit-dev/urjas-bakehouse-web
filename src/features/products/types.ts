/**
 * Catalogue domain types.
 *
 * These describe the shape the **application** works with, not the shape
 * Appwrite stores. Rows are mapped into these types at the repository boundary
 * (see `schemas.ts`), so a schema change — or Appwrite's Collections→Tables
 * rename — never reaches a component.
 *
 * All monetary values are **integer cents**. `4200` is `$42.00`. Floats are
 * never used for money.
 */

/**
 * Two kinds of product:
 *
 * - `standard` — one fixed price and one stock count. Cheesecakes, brownies,
 *   cupcakes, gift hampers.
 * - `cake` — the customer chooses a weight and a flavour. Price comes from the
 *   chosen weight; the flavour may add a surcharge.
 */
export type ProductType = 'standard' | 'cake'

export type Availability = 'in_stock' | 'low_stock' | 'sold_out'

export type ProductBadge =
  | 'best_seller'
  | 'eggless'
  | 'handmade'
  | 'no_preservatives'
  | 'pickup_only'

export type DietaryTag =
  | 'eggless'
  | 'nut_free'
  | 'gluten_free'
  | 'vegetarian'
  | 'contains_nuts'
  | 'contains_dairy'

/* -------------------------------------------------------------------------- */
/*  Cake weights                                                              */
/* -------------------------------------------------------------------------- */

/**
 * Every weight the bakehouse can produce, in grams.
 *
 * This is the **catalogue-wide vocabulary**, not what any one cake offers. A
 * cake supports a weight only when it has a `ProductVariant` row for it, and
 * each of those rows carries its own price — a 2 kg cake is not twice the price
 * of a 1 kg one, so prices are never derived by multiplication.
 */
export const CAKE_WEIGHTS_GRAMS = [500, 1000, 1500, 2000, 2500, 3000, 3500, 4000] as const

export type CakeWeightGrams = (typeof CAKE_WEIGHTS_GRAMS)[number]

export function isCakeWeight(value: number): value is CakeWeightGrams {
  return (CAKE_WEIGHTS_GRAMS as readonly number[]).includes(value)
}

/** `500` → `"500g"`, `1500` → `"1.5kg"`. */
export function formatWeight(grams: CakeWeightGrams): string {
  return grams < 1000 ? `${String(grams)}g` : `${String(grams / 1000)}kg`
}

/* -------------------------------------------------------------------------- */
/*  Entities                                                                  */
/* -------------------------------------------------------------------------- */

/**
 * Re-exported so the catalogue mappers in `schemas.ts` have one import site.
 * The definition lives in the categories feature.
 */
export type { Category } from '@/features/categories/types'

/**
 * One image belonging to a product.
 *
 * A separate entity rather than an array of file IDs on the product, because
 * each image needs its own alt text and ordering — and alt text is not optional
 * on this site.
 */
export interface ProductImage {
  id: string
  productId: string
  fileId: string
  /** Describes the photograph. Required; never derived from the product name. */
  alt: string
  sortOrder: number
  isPrimary: boolean
}

/**
 * A flavour in the shared library, e.g. "Chocolate Truffle".
 *
 * Global rather than per-product so the same flavour can be offered on several
 * cakes without being retyped, and renaming it updates every cake at once.
 */
export interface CakeFlavour {
  id: string
  name: string
  slug: string
  description?: string
  isActive: boolean
  sortOrder: number
}

/**
 * The link that says "this cake offers this flavour", with a per-cake price
 * adjustment.
 *
 * A join row rather than an array on the product: the surcharge belongs to the
 * pairing, not to the flavour. Pistachio may add $4 on a small cake and $8 on a
 * large one.
 */
export interface ProductFlavour {
  id: string
  productId: string
  flavourId: string
  /** Added to the variant price. May be `0`, and may be negative for an offer. */
  priceDeltaCents: number
  isDefault: boolean
  isActive: boolean
  sortOrder: number
}

/** A flavour joined to its library entry, ready to render. */
export interface ResolvedFlavour {
  productFlavourId: string
  flavourId: string
  name: string
  slug: string
  description?: string
  priceDeltaCents: number
  isDefault: boolean
}

/**
 * One weight tier of a cake, with its own independent price and stock.
 *
 * Only weights that have a variant row are offered, which is how each cake
 * chooses the subset it supports.
 */
export interface ProductVariant {
  id: string
  productId: string
  weightGrams: CakeWeightGrams
  /** Independent price. Never computed from another tier. */
  priceCents: number
  sku?: string
  stock: number
  isActive: boolean
  sortOrder: number
}

/**
 * The fields needed to render a product in a listing.
 *
 * A grid of thirty cards must not pull thirty descriptions, so detail pages
 * load `Product` and listings load this.
 */
export interface ProductSummary {
  id: string
  slug: string
  name: string
  shortDescription?: string
  categoryId: string
  categoryName: string
  categorySlug: string
  type: ProductType
  /**
   * Display price in cents. For a `cake` this is the lowest active variant
   * price, shown as "From $48.00".
   */
  priceCents: number
  compareAtPriceCents?: number
  currency: string
  availability: Availability
  badges: readonly ProductBadge[]
  dietaryTags: readonly DietaryTag[]
  imageFileId?: string
  imageAlt: string
  isFeatured: boolean
  isBestSeller: boolean
  sortOrder: number
  /**
   * ISO 8601, from Appwrite's `$createdAt`. Carried on the summary because the
   * "Newest" sort needs it, and a listing must not have to load full products
   * to order itself.
   */
  createdAt: string
}

/** The full product, as loaded by a detail page. */
export interface Product extends ProductSummary {
  description?: string
  sku?: string
  stock: number
  lowStockThreshold: number
  trackInventory: boolean
  ingredients?: string
  allergens?: string
  /** Servings, slicing and how to present it. Distinct from storage advice. */
  servingInfo?: string
  storageInfo?: string
  pickupInfo?: string
  isActive: boolean
  /**
   * Whether this product accepts a short personal message — "Happy Birthday
   * Aanya" piped on a cake. Off by default: a brownie has nowhere to put one.
   */
  allowsMessage: boolean
  /** Character budget for that message. What the bakehouse can actually pipe. */
  messageMaxLength: number
  seoTitle?: string
  seoDescription?: string
  images: readonly ProductImage[]
  /** Populated for `cake` products only. Empty for `standard`. */
  variants: readonly ProductVariant[]
  /** Populated for `cake` products only. Empty for `standard`. */
  flavours: readonly ResolvedFlavour[]
}

/* -------------------------------------------------------------------------- */
/*  Labels                                                                    */
/* -------------------------------------------------------------------------- */

export const BADGE_LABELS: Record<ProductBadge, string> = {
  best_seller: 'Best Seller',
  eggless: 'Eggless',
  handmade: 'Handmade',
  no_preservatives: 'No Preservatives',
  pickup_only: 'Pickup Only',
}

export const DIETARY_LABELS: Record<DietaryTag, string> = {
  eggless: 'Eggless',
  nut_free: 'Nut Free',
  gluten_free: 'Gluten Free',
  vegetarian: 'Vegetarian',
  contains_nuts: 'Contains Nuts',
  contains_dairy: 'Contains Dairy',
}

export const AVAILABILITY_LABELS: Record<Availability, string> = {
  in_stock: 'Available',
  low_stock: 'Only a few left',
  sold_out: 'Sold out',
}

/* -------------------------------------------------------------------------- */
/*  Listing: sorting and filtering                                            */
/* -------------------------------------------------------------------------- */

/**
 * The orders a customer can put a listing in.
 *
 * `featured` is the default and is not "no order": it puts the bakehouse's own
 * choices first — featured items, then best sellers, then the curated
 * `sortOrder` — which is what a shopper expects from a boutique's front page.
 */
export const SORT_OPTIONS = ['featured', 'newest', 'price-asc', 'price-desc'] as const

export type SortOption = (typeof SORT_OPTIONS)[number]

export const SORT_LABELS: Record<SortOption, string> = {
  featured: 'Featured',
  newest: 'Newest',
  'price-asc': 'Price: Low to High',
  'price-desc': 'Price: High to Low',
}

export const DEFAULT_SORT: SortOption = 'featured'

export function isSortOption(value: string): value is SortOption {
  return (SORT_OPTIONS as readonly string[]).includes(value)
}
