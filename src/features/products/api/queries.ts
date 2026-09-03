import { useCallback } from 'react'
import { useQuery } from '@tanstack/react-query'
import type { UseQueryResult } from '@tanstack/react-query'

import { productRepository } from './productRepository'
import type { Product, ProductSummary } from '../types'

/**
 * Query keys for the catalogue.
 *
 * A factory rather than scattered array literals so that a key is written once
 * and invalidation cannot miss a spot: `queryClient.invalidateQueries({ queryKey:
 * productKeys.all })` reaches every product query, including future ones.
 */
export const productKeys = {
  all: ['products'] as const,
  catalog: () => [...productKeys.all, 'catalog'] as const,
  detail: (slug: string) => [...productKeys.all, 'detail', slug] as const,
}

/**
 * The catalogue, fetched **once** per session and shared by every surface that
 * shows products.
 *
 * This is the answer to "do not duplicate data fetching across components".
 * Best Sellers, What's Baking, /shop and /shop/:category are all views of the
 * same list, so they all read this one cache entry and derive what they need
 * through `select`. Moving between them issues no further requests, and
 * filtering by category is instant because the data is already in memory.
 *
 * `select` runs on the cached data without re-fetching, and TanStack Query
 * compares its result so an unrelated re-render does not cascade. It has to be
 * referentially stable, hence the `useCallback` in each hook below.
 */
function useCatalogQuery<TSelected>(
  select: (products: readonly ProductSummary[]) => TSelected,
): UseQueryResult<TSelected, Error> {
  return useQuery({
    queryKey: productKeys.catalog(),
    queryFn: () => productRepository.listAll(),
    select,
  })
}

const identity = (products: readonly ProductSummary[]) => products

/** Every active product. The listing pages filter and sort this themselves. */
export function useCatalog(): UseQueryResult<readonly ProductSummary[], Error> {
  return useCatalogQuery(identity)
}

/** Best sellers, for the homepage. Derived from the catalogue, not re-fetched. */
export function useBestSellers(limit?: number): UseQueryResult<readonly ProductSummary[], Error> {
  return useCatalogQuery(
    useCallback(
      (products: readonly ProductSummary[]) => {
        const items = products.filter((product) => product.isBestSeller)
        return limit === undefined ? items : items.slice(0, limit)
      },
      [limit],
    ),
  )
}

/**
 * The "What's Baking" rail.
 *
 * Sold-out items are dropped: a highlights rail is an invitation, and leading
 * with something unavailable is a poor first impression. The shop grid still
 * shows sold-out products, where the information is useful.
 */
export function useHighlights(limit?: number): UseQueryResult<readonly ProductSummary[], Error> {
  return useCatalogQuery(
    useCallback(
      (products: readonly ProductSummary[]) => {
        const items = products.filter((product) => product.availability !== 'sold_out')
        return limit === undefined ? items : items.slice(0, limit)
      },
      [limit],
    ),
  )
}

/**
 * One product, with everything a detail page renders.
 *
 * Its own query rather than a slice of the catalogue: a summary carries no
 * description, images, variants or flavours, and loading those for every
 * product to render one page would be wasteful.
 *
 * A missing product resolves to `null` rather than throwing, because "no such
 * product" is a 404 page, not an error state.
 */
export function useProductDetail(slug: string | undefined): UseQueryResult<Product | null, Error> {
  return useQuery({
    queryKey: productKeys.detail(slug ?? ''),
    queryFn: () => productRepository.getDetailBySlug(slug ?? ''),
    enabled: slug !== undefined && slug.length > 0,
  })
}
