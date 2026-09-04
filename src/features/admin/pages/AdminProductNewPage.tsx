import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { LoadingFallback } from '@/components/feedback/LoadingBoundary'
import { ErrorState } from '@/components/feedback/ErrorState'
import { useAdminCategories } from '@/features/categories/api/adminQueries'
import { useAdminFlavours } from '@/features/flavours/api/adminQueries'
import { emptyProductForm } from '@/features/products/adminSchema'
import type { ProductFormValues } from '@/features/products/adminSchema'
import { useCreateProduct } from '@/features/products/api/adminQueries'
import { toProductErrorMessage } from '@/features/products/api/adminProductRepository'
import { ProductForm } from '@/features/products/components/admin/ProductForm'

import { AdminPageHeader } from '../components/AdminPageHeader'
import { resolveCategoryRef } from './productCategory'

/** `/admin/products/new` — create a standard product. */
export function AdminProductNewPage() {
  const categories = useAdminCategories()
  // Loaded up front so the cake sections have their tick boxes the moment the
  // kind of product is switched, rather than popping in a request later.
  const flavours = useAdminFlavours()
  const create = useCreateProduct()
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(values: ProductFormValues) {
    setError(null)

    const category = resolveCategoryRef(categories.data ?? [], values.categoryId)
    if (category === null) {
      setError('That category no longer exists. Choose another one.')
      return
    }

    try {
      const product = await create.mutateAsync({ values, category })
      void navigate(`/admin/products/${product.id}`, { replace: true })
    } catch (cause) {
      setError(toProductErrorMessage(cause))
    }
  }

  if (categories.isPending || flavours.isPending) {
    return <LoadingFallback label="Loading categories" />
  }

  if (categories.isError || flavours.isError) {
    return (
      <ErrorState
        error={categories.error ?? flavours.error}
        title="Categories didn't load"
        description="A product has to be filed under a category, and the list of them could not be fetched."
        showHomeLink={false}
        onRetry={() => {
          void categories.refetch()
          void flavours.refetch()
        }}
      />
    )
  }

  return (
    <>
      <AdminPageHeader
        title="New product"
        description="Pictures are added after the product exists — there is nothing to attach them to until then."
      />

      <ProductForm
        isNew
        defaultValues={emptyProductForm('', flavours.data)}
        flavourLibrary={flavours.data}
        categories={categories.data}
        submitting={create.isPending}
        error={error}
        submitLabel="Create product"
        cancelTo="/admin/products"
        onSubmit={handleSubmit}
      />
    </>
  )
}
