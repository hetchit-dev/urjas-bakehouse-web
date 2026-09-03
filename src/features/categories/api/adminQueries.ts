import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { UseQueryResult } from '@tanstack/react-query'

import * as api from './adminCategoryRepository'
import { categoryKeys } from './queries'
import type { Category } from '../types'

/**
 * Admin category queries and mutations.
 *
 * ## Invalidation
 *
 * Every mutation invalidates `categoryKeys.all`, which covers both this list
 * and the storefront's `['categories','list']`. That matters: the header, the
 * shop filters and the homepage grid are all reading the customer-facing list
 * from the same cache, and an admin who deactivates a category and then clicks
 * "View storefront" should not be shown the version from five minutes ago.
 *
 * Products are invalidated too wherever a category's name or slug can have
 * changed, because `products` denormalises both — see the note on the update
 * mutation.
 */

export const adminCategoryKeys = {
  all: [...categoryKeys.all, 'admin'] as const,
  list: () => [...adminCategoryKeys.all, 'list'] as const,
  productCount: (categoryId: string) =>
    [...adminCategoryKeys.all, 'product-count', categoryId] as const,
}

/**
 * Every category, including inactive ones.
 *
 * `staleTime: 0`. This is the screen where the data is being changed, and a
 * cached list that disagrees with what was just saved is worse here than a
 * request that was not strictly needed.
 */
export function useAdminCategories(): UseQueryResult<readonly Category[], Error> {
  return useQuery({
    queryKey: adminCategoryKeys.list(),
    queryFn: () => api.listAllCategories(),
    staleTime: 0,
  })
}

/**
 * How many products are filed under a category.
 *
 * Fetched when the delete dialog opens, so the question asked is about the
 * catalogue as it is now rather than as it was when the page loaded.
 */
export function useProductCount(categoryId: string | null): UseQueryResult<number, Error> {
  return useQuery({
    queryKey: adminCategoryKeys.productCount(categoryId ?? ''),
    queryFn: () => api.countProductsInCategory(categoryId ?? ''),
    enabled: categoryId !== null,
    staleTime: 0,
  })
}

function useInvalidate() {
  const queryClient = useQueryClient()

  return async (options: { products?: boolean } = {}) => {
    await queryClient.invalidateQueries({ queryKey: categoryKeys.all })
    if (options.products === true) {
      await queryClient.invalidateQueries({ queryKey: ['products'] })
    }
  }
}

export function useCreateCategory() {
  const invalidate = useInvalidate()

  return useMutation({
    mutationFn: (input: Parameters<typeof api.createCategory>[0]) => api.createCategory(input),
    onSuccess: () => invalidate(),
  })
}

/**
 * Saves an edited category.
 *
 * Products carry a denormalised `categoryName` and `categorySlug` so that a
 * product grid is one query rather than one per card. Renaming a category
 * therefore leaves every product holding the old label until something rewrites
 * them — a backfill the products screen will own, since it is the screen that
 * knows how to write a product.
 *
 * Until then this invalidates the product cache so nothing serves a stale mix
 * of old and new, and the storefront reads the category's own row for anything
 * it displays as the category name.
 */
export function useUpdateCategory() {
  const invalidate = useInvalidate()

  return useMutation({
    mutationFn: (variables: {
      id: string
      input: Parameters<typeof api.updateCategory>[1]
      sortOrder: number
    }) => api.updateCategory(variables.id, variables.input, variables.sortOrder),
    onSuccess: () => invalidate({ products: true }),
  })
}

export function useSetCategoryActive() {
  const invalidate = useInvalidate()

  return useMutation({
    mutationFn: (variables: { id: string; isActive: boolean }) =>
      api.setCategoryActive(variables.id, variables.isActive),
    onSuccess: () => invalidate(),
  })
}

export function useReorderCategories() {
  const invalidate = useInvalidate()

  return useMutation({
    mutationFn: (orderedIds: readonly string[]) => api.reorderCategories(orderedIds),
    onSuccess: () => invalidate(),
  })
}

export function useDeleteCategory() {
  const invalidate = useInvalidate()

  return useMutation({
    mutationFn: (id: string) => api.deleteCategory(id),
    onSuccess: () => invalidate({ products: true }),
  })
}
