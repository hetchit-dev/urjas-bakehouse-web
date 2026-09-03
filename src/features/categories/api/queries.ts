import { useQuery } from '@tanstack/react-query'
import type { UseQueryResult } from '@tanstack/react-query'

import { categoryRepository } from './categoryRepository'
import type { Category } from '../types'

export const categoryKeys = {
  all: ['categories'] as const,
  list: () => [...categoryKeys.all, 'list'] as const,
}

/**
 * The active categories, in display order.
 *
 * One cache entry shared by the homepage grid, the shop's filter panel and the
 * category page's heading — five rows fetched once per session.
 */
export function useCategories(): UseQueryResult<readonly Category[], Error> {
  return useQuery({
    queryKey: categoryKeys.list(),
    queryFn: () => categoryRepository.list(),
  })
}
