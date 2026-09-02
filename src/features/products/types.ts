/**
 * Product domain types.
 *
 * These describe the shape the **application** works with, not the shape
 * Appwrite stores. Documents are mapped into these types at the repository
 * boundary, so a schema change — or the Collections/Tables rename in newer
 * Appwrite versions — never reaches a component.
 */

/** Matches the `type` attribute on the `products` collection. */
export type ProductType = 'standard' | 'customizable'

export type Availability = 'in_stock' | 'low_stock' | 'sold_out'

/** Values mirror the `badges` attribute on the `products` collection. */
export type ProductBadge =
  | 'best_seller'
  | 'eggless'
  | 'handmade'
  | 'no_preservatives'
  | 'pickup_only'

/**
 * The fields needed to render a product in a listing. Detail pages load a
 * fuller `Product`; a grid of thirty cards should not pull thirty descriptions.
 */
export interface ProductSummary {
  id: string
  slug: string
  name: string
  /** Display name of the category, e.g. "Cheesecakes". */
  categoryName: string
  categorySlug: string
  type: ProductType
  /**
   * Price in **integer cents**. For a customizable product this is the lowest
   * active weight tier, shown as "From $48.00".
   */
  priceCents: number
  /** Original price when on offer, in cents. Rendered struck through. */
  compareAtPriceCents?: number
  currency: string
  availability: Availability
  badges: readonly ProductBadge[]
  /** Appwrite Storage file id. Undefined until real photography exists. */
  imageFileId?: string
  /** Describes the photograph for anyone who cannot see it. Always present. */
  imageAlt: string
}

/** Human-readable label for a badge. */
export const BADGE_LABELS: Record<ProductBadge, string> = {
  best_seller: 'Best Seller',
  eggless: 'Eggless',
  handmade: 'Handmade',
  no_preservatives: 'No Preservatives',
  pickup_only: 'Pickup Only',
}

export const AVAILABILITY_LABELS: Record<Availability, string> = {
  in_stock: 'Available',
  low_stock: 'Only a few left',
  sold_out: 'Sold out',
}
