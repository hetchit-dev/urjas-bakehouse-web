import { DEVELOPMENT_PRODUCTS, DEVELOPMENT_PRODUCT_DETAILS } from '../data/developmentProducts'

import type { ProductRepository } from './productRepository'

/**
 * Reads from the in-memory development fixtures.
 *
 * Only reached when `catalogSource` resolves to `development` — see that module
 * for when that happens and how it is signalled on screen.
 */
export const staticProductRepository: ProductRepository = {
  listAll() {
    return Promise.resolve(DEVELOPMENT_PRODUCTS)
  },

  listBestSellers(limit) {
    const items = DEVELOPMENT_PRODUCTS.filter((product) => product.isBestSeller)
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

  getDetailBySlug(slug) {
    return Promise.resolve(
      DEVELOPMENT_PRODUCT_DETAILS.find((product) => product.slug === slug) ?? null,
    )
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
