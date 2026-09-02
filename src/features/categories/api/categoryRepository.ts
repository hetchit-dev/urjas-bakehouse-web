import { DEVELOPMENT_CATEGORIES } from '../data/developmentCategories'
import type { Category } from '../types'

/**
 * How the application reads categories.
 *
 * Asynchronous by design so that replacing the static source with Appwrite is a
 * change to this file alone. See the note on `ProductRepository`.
 */
export interface CategoryRepository {
  /** Active categories in display order. */
  list(): Promise<readonly Category[]>
  getBySlug(slug: string): Promise<Category | null>
}

export const staticCategoryRepository: CategoryRepository = {
  list() {
    return Promise.resolve(DEVELOPMENT_CATEGORIES)
  },

  getBySlug(slug) {
    return Promise.resolve(
      DEVELOPMENT_CATEGORIES.find((category) => category.slug === slug) ?? null,
    )
  },
}

/** Single swap point for the Appwrite implementation. */
export const categoryRepository: CategoryRepository = staticCategoryRepository
