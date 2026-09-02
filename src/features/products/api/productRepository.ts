import { DEVELOPMENT_PRODUCTS } from '../data/developmentProducts'
import type { ProductSummary } from '../types'

/**
 * How the application reads products.
 *
 * Every method is asynchronous even though the current implementation resolves
 * immediately. That is the point: components are written against the interface
 * they will really have, so swapping the static source for Appwrite is a change
 * to this file alone and touches no UI.
 *
 * Implementations must return **domain types**, never raw Appwrite documents.
 */
export interface ProductRepository {
  /** Products flagged as best sellers, most prominent first. */
  listBestSellers(limit?: number): Promise<readonly ProductSummary[]>
  /** Products within one category, by slug. */
  listByCategory(categorySlug: string, limit?: number): Promise<readonly ProductSummary[]>
  /** A single product by slug, or `null` when it does not exist. */
  getBySlug(slug: string): Promise<ProductSummary | null>
  /** A rotating selection for the "What's Baking" rail on the homepage. */
  listHighlights(limit?: number): Promise<readonly ProductSummary[]>
}

/**
 * Reads from the in-memory development fixtures.
 *
 * Replaced by `appwriteProductRepository` — which will query the `products`
 * collection and map documents through `toProductSummary` — at the catalogue
 * phase. See docs/IMPLEMENTATION_PLAN.md §11.
 */
export const staticProductRepository: ProductRepository = {
  listBestSellers(limit) {
    const items = DEVELOPMENT_PRODUCTS.filter((product) =>
      product.badges.includes('best_seller'),
    )
    return Promise.resolve(limit === undefined ? items : items.slice(0, limit))
  },

  listByCategory(categorySlug, limit) {
    const items = DEVELOPMENT_PRODUCTS.filter(
      (product) => product.categorySlug === categorySlug,
    )
    return Promise.resolve(limit === undefined ? items : items.slice(0, limit))
  },

  getBySlug(slug) {
    return Promise.resolve(DEVELOPMENT_PRODUCTS.find((product) => product.slug === slug) ?? null)
  },

  listHighlights(limit) {
    /*
     * Sold-out items are filtered out rather than shown greyed: a highlights
     * rail is an invitation, and leading with something unavailable is a poor
     * first impression. The grid still shows sold-out products, where the
     * information is useful.
     */
    const items = DEVELOPMENT_PRODUCTS.filter((product) => product.availability !== 'sold_out')
    return Promise.resolve(limit === undefined ? items : items.slice(0, limit))
  },
}

/**
 * The repository the application uses.
 *
 * Single swap point: when Appwrite is provisioned, this becomes
 * `appwriteProductRepository` and nothing else changes.
 */
export const productRepository: ProductRepository = staticProductRepository
