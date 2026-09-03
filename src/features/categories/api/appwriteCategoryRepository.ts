import { Query } from 'appwrite'

import { appwriteConfig } from '@/lib/appwrite/config'
import { listAllRows } from '@/lib/appwrite/listAllRows'
import { toCategory } from '@/features/products/schemas'

import type { CategoryRepository } from './categoryRepository'

/**
 * Reads categories from Appwrite.
 *
 * `getBySlug` filters the full list rather than issuing its own query: there
 * are five categories, the list is already cached by TanStack Query, and a
 * second round trip to re-read one of five rows buys nothing.
 */
export const appwriteCategoryRepository: CategoryRepository = {
  async list() {
    const rows = await listAllRows(appwriteConfig.tables.categories, [
      Query.equal('isActive', true),
      Query.orderAsc('sortOrder'),
    ])
    return rows.map(toCategory)
  },

  async getBySlug(slug) {
    const categories = await this.list()
    return categories.find((category) => category.slug === slug) ?? null
  },
}
