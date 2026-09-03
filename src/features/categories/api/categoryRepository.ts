import { catalogSource } from '@/lib/catalogSource'
import type { Category } from '../types'

/**
 * How the application reads categories.
 *
 * Asynchronous by design so that the source can be swapped without touching a
 * component. See the note on `ProductRepository`.
 */
export interface CategoryRepository {
  /** Active categories in display order. */
  list(): Promise<readonly Category[]>
  getBySlug(slug: string): Promise<Category | null>
}

/** Resolved once at module load, from `catalogSource`. */
export const categoryRepository: CategoryRepository =
  catalogSource === 'appwrite'
    ? await import('./appwriteCategoryRepository').then(
        (module) => module.appwriteCategoryRepository,
      )
    : await import('./staticCategoryRepository').then(
        (module) => module.staticCategoryRepository,
      )
