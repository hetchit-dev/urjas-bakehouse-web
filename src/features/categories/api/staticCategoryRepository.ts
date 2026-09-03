import { DEVELOPMENT_CATEGORIES } from '../data/developmentCategories'

import type { CategoryRepository } from './categoryRepository'

/** Reads the in-memory development fixtures. See `catalogSource.ts`. */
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
