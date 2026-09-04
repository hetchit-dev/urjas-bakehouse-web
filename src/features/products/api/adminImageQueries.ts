import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { UseQueryResult } from '@tanstack/react-query'

import * as api from './adminImageRepository'
import { productKeys } from './queries'
import type { ProductImage } from '../types'

/**
 * Product image queries and mutations.
 *
 * Every mutation invalidates the whole product cache, not just this list: a
 * product's card in the shop shows its primary image, so adding, reordering or
 * deleting one changes what the storefront renders.
 */

export const imageKeys = {
  all: [...productKeys.all, 'images'] as const,
  forProduct: (productId: string) => [...imageKeys.all, productId] as const,
}

export function useProductImages(
  productId: string | undefined,
): UseQueryResult<readonly ProductImage[], Error> {
  return useQuery({
    queryKey: imageKeys.forProduct(productId ?? ''),
    queryFn: () => api.listProductImages(productId ?? ''),
    enabled: productId !== undefined && productId.length > 0,
    staleTime: 0,
  })
}

function useInvalidate() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: productKeys.all })
}

export function useAddProductImage() {
  const invalidate = useInvalidate()

  return useMutation({
    mutationFn: (input: api.AddImageInput & { onProgress?: (percent: number) => void }) =>
      api.addProductImage(input, input.onProgress ? { onProgress: input.onProgress } : {}),
    onSuccess: () => invalidate(),
  })
}

export function useUpdateImageAlt() {
  const invalidate = useInvalidate()

  return useMutation({
    mutationFn: (input: { imageId: string; alt: string }) =>
      api.updateImageAlt(input.imageId, input.alt),
    onSuccess: () => invalidate(),
  })
}

export function useSetPrimaryImage() {
  const invalidate = useInvalidate()

  return useMutation({
    mutationFn: (input: { productId: string; imageId: string }) =>
      api.setPrimaryImage(input.productId, input.imageId),
    onSuccess: () => invalidate(),
  })
}

export function useReorderProductImages() {
  const invalidate = useInvalidate()

  return useMutation({
    mutationFn: (input: { productId: string; orderedIds: readonly string[] }) =>
      api.reorderProductImages(input.productId, input.orderedIds),
    onSuccess: () => invalidate(),
  })
}

export function useDeleteProductImage() {
  const invalidate = useInvalidate()

  return useMutation({
    mutationFn: (input: { productId: string; imageId: string }) =>
      api.deleteProductImage(input.productId, input.imageId),
    onSuccess: () => invalidate(),
  })
}
