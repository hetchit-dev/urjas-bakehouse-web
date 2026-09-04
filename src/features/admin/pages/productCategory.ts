import type { Category } from '@/features/categories/types'
import type { CategoryRef } from '@/features/products/api/adminProductRepository'

/**
 * Resolves the chosen category id to the name and slug a product row stores
 * alongside it.
 *
 * Products denormalise `categoryName` and `categorySlug` so a product grid is
 * one query rather than one per card, which means whoever writes a product has
 * to supply all three. Doing it here rather than in the repository keeps the
 * repository from needing its own category query — and returning `null` for an
 * id that no longer resolves means a category deleted in another browser
 * produces a clear message instead of a row with an empty category name.
 */
export function resolveCategoryRef(
  categories: readonly Category[],
  categoryId: string,
): CategoryRef | null {
  const category = categories.find((candidate) => candidate.id === categoryId)
  if (!category) return null

  return { id: category.id, name: category.name, slug: category.slug }
}
