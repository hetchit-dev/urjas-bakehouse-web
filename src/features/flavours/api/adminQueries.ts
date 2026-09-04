import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { UseQueryResult } from '@tanstack/react-query'

import * as api from './adminFlavourRepository'
import type { FlavourFormValues } from '../adminSchema'
import type { CakeFlavour } from '@/features/products/types'

/**
 * Cake-flavour queries and mutations.
 *
 * Mutations invalidate the product cache as well as the flavour cache: a cake's
 * flavour list is resolved through the library, so renaming or hiding a flavour
 * changes what every cake shows.
 */

export const flavourKeys = {
  all: ['flavours'] as const,
  list: () => [...flavourKeys.all, 'list'] as const,
  usage: (flavourId: string) => [...flavourKeys.all, 'usage', flavourId] as const,
}

export function useAdminFlavours(): UseQueryResult<readonly CakeFlavour[], Error> {
  return useQuery({
    queryKey: flavourKeys.list(),
    queryFn: () => api.listAllFlavours(),
    staleTime: 0,
  })
}

export function useFlavourUsage(flavourId: string | null): UseQueryResult<number, Error> {
  return useQuery({
    queryKey: flavourKeys.usage(flavourId ?? ''),
    queryFn: () => api.countCakesUsingFlavour(flavourId ?? ''),
    enabled: flavourId !== null,
    staleTime: 0,
  })
}

function useInvalidate() {
  const queryClient = useQueryClient()

  return async () => {
    await queryClient.invalidateQueries({ queryKey: flavourKeys.all })
    await queryClient.invalidateQueries({ queryKey: ['products'] })
  }
}

export function useCreateFlavour() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: (values: FlavourFormValues) => api.createFlavour(values),
    onSuccess: () => invalidate(),
  })
}

export function useUpdateFlavour() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: (input: { id: string; values: FlavourFormValues; sortOrder: number }) =>
      api.updateFlavour(input.id, input.values, input.sortOrder),
    onSuccess: () => invalidate(),
  })
}

export function useSetFlavourActive() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: (input: { id: string; isActive: boolean }) =>
      api.setFlavourActive(input.id, input.isActive),
    onSuccess: () => invalidate(),
  })
}

export function useReorderFlavours() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: (orderedIds: readonly string[]) => api.reorderFlavours(orderedIds),
    onSuccess: () => invalidate(),
  })
}

export function useDeleteFlavour() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: (id: string) => api.deleteFlavour(id),
    onSuccess: () => invalidate(),
  })
}
