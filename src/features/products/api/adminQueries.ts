import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { UseQueryResult } from '@tanstack/react-query'

import { categoryKeys } from '@/features/categories/api/queries'

import * as api from './adminProductRepository'
import { productKeys } from './queries'
import type { Product } from '../types'
import type { ProductForEditing } from './adminProductRepository'
import type { ProductFormValues } from '../adminSchema'

/**
 * Admin product queries and mutations.
 *
 * Every mutation invalidates `productKeys.all`, which covers the storefront's
 * single shared catalogue query as well as this list. That matters: the shop
 * page, the category pages, Best Sellers and What's Baking all read from that
 * one cache entry, and an admin who changes a price and then clicks "View
 * storefront" must not be shown the old one.
 */

export const adminProductKeys = {
  all: [...productKeys.all, 'admin'] as const,
  list: () => [...adminProductKeys.all, 'list'] as const,
  detail: (id: string) => [...adminProductKeys.all, 'detail', id] as const,
  orderLines: (id: string) => [...adminProductKeys.all, 'order-lines', id] as const,
}

/**
 * Every product, active or not.
 *
 * `staleTime: 0` — this is the screen where the data is being changed, and a
 * cached list that disagrees with what was just saved is worse here than a
 * request that was not strictly needed.
 */
export function useAdminProducts(): UseQueryResult<readonly Product[], Error> {
  return useQuery({
    queryKey: adminProductKeys.list(),
    queryFn: () => api.listAllProducts(),
    staleTime: 0,
  })
}

/**
 * One product, for the editor.
 *
 * Fetched by id rather than read out of the list cache: the editor is reachable
 * by URL, so somebody arriving from a bookmark or a page refresh has no list to
 * read from.
 */
export function useAdminProduct(
  id: string | undefined,
): UseQueryResult<ProductForEditing | null, Error> {
  return useQuery({
    queryKey: adminProductKeys.detail(id ?? ''),
    queryFn: () => api.getProductForEditing(id ?? ''),
    enabled: id !== undefined && id.length > 0,
    staleTime: 0,
  })
}

/** How many order lines reference a product. Asked when the delete dialog opens. */
export function useOrderLineCount(productId: string | null): UseQueryResult<number, Error> {
  return useQuery({
    queryKey: adminProductKeys.orderLines(productId ?? ''),
    queryFn: () => api.countOrderLines(productId ?? ''),
    enabled: productId !== null,
    staleTime: 0,
  })
}

function useInvalidate() {
  const queryClient = useQueryClient()

  return async () => {
    await queryClient.invalidateQueries({ queryKey: productKeys.all })
    // A cake's flavour pairings are read through the library, so a save that
    // changed which flavours a cake offers changes what the library screen's
    // delete guard would count.
    await queryClient.invalidateQueries({ queryKey: ['flavours'] })
    // A product carries its category's name and slug, so the two lists are not
    // independent — and the category screen shows nothing about products, but
    // its delete guard counts them.
    await queryClient.invalidateQueries({ queryKey: categoryKeys.all })
  }
}

export interface ProductMutationInput {
  values: ProductFormValues
  category: api.CategoryRef
}

export function useCreateProduct() {
  const invalidate = useInvalidate()

  return useMutation({
    mutationFn: (input: ProductMutationInput) => api.createProduct(input.values, input.category),
    onSuccess: () => invalidate(),
  })
}

export function useUpdateProduct() {
  const invalidate = useInvalidate()

  return useMutation({
    mutationFn: (input: ProductMutationInput & { id: string }) =>
      api.updateProduct(input.id, input.values, input.category),
    onSuccess: () => invalidate(),
  })
}

export function useSetProductFlag() {
  const invalidate = useInvalidate()

  return useMutation({
    mutationFn: (input: { id: string; flag: 'isActive' | 'isFeatured'; value: boolean }) =>
      api.setProductFlag(input.id, input.flag, input.value),
    onSuccess: () => invalidate(),
  })
}

export function useDeleteProduct() {
  const invalidate = useInvalidate()

  return useMutation({
    mutationFn: (id: string) => api.deleteProduct(id),
    onSuccess: () => invalidate(),
  })
}
