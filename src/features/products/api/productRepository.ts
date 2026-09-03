import { catalogSource } from '@/lib/catalogSource'
import type { Product, ProductSummary } from '../types'

/**
 * How the application reads products.
 *
 * Every method is asynchronous, and every one returns **domain types**, never
 * raw Appwrite rows. That is the seam: swapping the source is a change to this
 * file and its two implementations, and touches no component.
 */
export interface ProductRepository {
  /**
   * Every active product, in the bakehouse's own display order.
   *
   * The listing pages filter and sort this in the browser — see the note on
   * `appwriteProductRepository.listAll`.
   */
  listAll(): Promise<readonly ProductSummary[]>
  /** Products flagged as best sellers, most prominent first. */
  listBestSellers(limit?: number): Promise<readonly ProductSummary[]>
  /** Products within one category, by slug. */
  listByCategory(categorySlug: string, limit?: number): Promise<readonly ProductSummary[]>
  /** A single product by slug, or `null` when it does not exist. */
  getBySlug(slug: string): Promise<ProductSummary | null>
  /** The full product a detail page needs, or `null`. */
  getDetailBySlug(slug: string): Promise<Product | null>
  /** A rotating selection for the "What's Baking" rail on the homepage. */
  listHighlights(limit?: number): Promise<readonly ProductSummary[]>
}

/**
 * The repository the application uses.
 *
 * Resolved once at module load. **Both** implementations are imported lazily,
 * which is what keeps the invented fixtures out of a production bundle
 * entirely: in Appwrite mode that chunk is never fetched, so there is no way
 * for placeholder prices and allergen text to reach a customer's screen.
 */
export const productRepository: ProductRepository =
  catalogSource === 'appwrite'
    ? await import('./appwriteProductRepository').then(
        (module) => module.appwriteProductRepository,
      )
    : await import('./staticProductRepository').then((module) => module.staticProductRepository)
