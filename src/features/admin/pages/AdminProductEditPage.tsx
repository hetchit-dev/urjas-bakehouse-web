import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { EmptyState } from '@/components/feedback/EmptyState'
import { ErrorState } from '@/components/feedback/ErrorState'
import { LoadingFallback } from '@/components/feedback/LoadingBoundary'
import { Button, ConfirmDialog, StatusBadge } from '@/components/ui'
import { buttonClassName } from '@/components/ui/buttonStyles'
import { useAdminCategories } from '@/features/categories/api/adminQueries'
import { useAdminFlavours } from '@/features/flavours/api/adminQueries'
import { productToFormInput } from '@/features/products/adminSchema'
import type { ProductFormValues } from '@/features/products/adminSchema'
import {
  useAdminProduct,
  useDeleteProduct,
  useOrderLineCount,
  useSetProductFlag,
  useUpdateProduct,
} from '@/features/products/api/adminQueries'
import { toProductErrorMessage } from '@/features/products/api/adminProductRepository'
import { ProductForm } from '@/features/products/components/admin/ProductForm'
import { ProductImageManager } from '@/features/products/components/admin/ProductImageManager'

import { AdminPageHeader } from '../components/AdminPageHeader'
import { resolveCategoryRef } from './productCategory'

import './admin-product-edit.css'

/**
 * `/admin/products/:productId` — edit a standard product.
 *
 * ## Deletion is refused once the product has been sold
 *
 * An order line snapshots the name and price it was bought at, so deleting the
 * product does not corrupt anybody's receipt. What it destroys is the
 * bakehouse's own ability to ask what that product sold in — the `productId` on
 * those lines becomes an id resolving to nothing, silently. Hiding achieves
 * everything deletion was wanted for and keeps the history, so the dialog's
 * primary action becomes "Hide it instead" rather than a dead end.
 */
export function AdminProductEditPage() {
  const { productId } = useParams<{ productId: string }>()
  const product = useAdminProduct(productId)
  const categories = useAdminCategories()
  // The whole library, so every flavour appears with a tick box rather than
  // only the ones this cake already offers.
  const flavours = useAdminFlavours()
  const update = useUpdateProduct()
  const setFlag = useSetProductFlag()
  const remove = useDeleteProduct()
  const navigate = useNavigate()

  const [error, setError] = useState<string | null>(null)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const orderLines = useOrderLineCount(confirmingDelete ? (productId ?? null) : null)

  async function handleSubmit(values: ProductFormValues) {
    if (!productId) return
    setError(null)

    const category = resolveCategoryRef(categories.data ?? [], values.categoryId)
    if (category === null) {
      setError('That category no longer exists. Choose another one.')
      return
    }

    try {
      await update.mutateAsync({ id: productId, values, category })
    } catch (cause) {
      setError(toProductErrorMessage(cause))
    }
  }

  /*
   * The offer made when deletion is refused. It flips one column rather than
   * resubmitting the form, so it cannot accidentally save whatever half-finished
   * edits are sitting in the fields behind the dialog.
   */
  async function handleHide() {
    if (!productId) return
    setError(null)

    try {
      await setFlag.mutateAsync({ id: productId, flag: 'isActive', value: false })
      setConfirmingDelete(false)
    } catch (cause) {
      setError(toProductErrorMessage(cause))
    }
  }

  async function handleDelete() {
    if (!productId) return
    setError(null)

    try {
      await remove.mutateAsync(productId)
      void navigate('/admin/products', { replace: true })
    } catch (cause) {
      setError(toProductErrorMessage(cause))
    }
  }

  if (product.isPending || categories.isPending || flavours.isPending) {
    return <LoadingFallback label="Loading the product" />
  }

  if (product.isError || categories.isError || flavours.isError) {
    return (
      <ErrorState
        error={product.error ?? categories.error ?? flavours.error}
        title="This didn't load"
        description="The product could not be fetched. Nothing has been changed."
        showHomeLink={false}
        onRetry={() => {
          void product.refetch()
          void categories.refetch()
          void flavours.refetch()
        }}
      />
    )
  }

  if (product.data === null) {
    return (
      <>
        <AdminPageHeader title="Product not found" />
        <EmptyState
          bordered
          title="There is no product at that address"
          description="It may have been deleted, or the link may be wrong."
          action={
            <Link to="/admin/products" className={buttonClassName({ variant: 'primary' })}>
              Back to products
            </Link>
          }
        />
      </>
    )
  }

  const { product: saved, variants, flavourLinks } = product.data
  const deleteBlocked = (orderLines.data ?? 0) > 0

  return (
    <>
      <AdminPageHeader
        title={saved.name}
        description={`/product/${saved.slug}`}
        actions={
          <div className="admin-product-edit__header-actions">
            <StatusBadge intent={saved.isActive ? 'success' : 'neutral'} size="sm">
              {saved.isActive ? 'In the shop' : 'Hidden'}
            </StatusBadge>
            {saved.isFeatured ? (
              <StatusBadge intent="info" size="sm">
                Featured
              </StatusBadge>
            ) : null}
          </div>
        }
      />

      <ProductForm
        isNew={false}
        /*
         * Keyed on the product id, so navigating from one product to another
         * rebuilds the form with the new defaults. Deliberately *not* keyed on
         * anything that changes when the row is refetched: that would throw
         * away whatever somebody was in the middle of typing.
         */
        key={saved.id}
        defaultValues={productToFormInput(saved, {
          variants,
          flavourLibrary: flavours.data,
          productFlavours: flavourLinks,
        })}
        categories={categories.data}
        flavourLibrary={flavours.data}
        submitting={update.isPending}
        error={error}
        submitLabel="Save changes"
        cancelTo="/admin/products"
        onSubmit={handleSubmit}
      />

      {/*
        Below the form and saved independently: photography is managed
        immediately rather than pending a Save, because an upload has already
        happened by the time the button would be pressed.
      */}
      <ProductImageManager productId={saved.id} productName={saved.name} />

      <section className="admin-product-edit__danger" aria-labelledby="delete-heading">
        <h2 id="delete-heading" className="admin-product-edit__danger-heading">
          Delete this product
        </h2>
        <p className="admin-product-edit__danger-note">
          Hiding it is almost always the better answer: it disappears from the shop, and the
          record of what it sold stays intact. Deletion cannot be undone.
        </p>
        <Button
          variant="danger"
          onClick={() => {
            setError(null)
            setConfirmingDelete(true)
          }}
        >
          Delete product
        </Button>
      </section>

      <ConfirmDialog
        open={confirmingDelete}
        title={deleteBlocked ? `${saved.name} has been sold` : `Delete ${saved.name}?`}
        description={
          deleteBlocked
            ? 'Hiding it keeps the record of what it sold. Deleting it would not.'
            : 'This cannot be undone.'
        }
        confirmLabel={deleteBlocked ? 'Hide it instead' : 'Delete product'}
        busyLabel={deleteBlocked ? 'Hiding' : 'Deleting'}
        tone={deleteBlocked ? 'primary' : 'danger'}
        busy={remove.isPending || setFlag.isPending}
        error={error}
        onCancel={() => {
          setConfirmingDelete(false)
        }}
        onConfirm={() => {
          if (deleteBlocked) {
            void handleHide()
            return
          }
          void handleDelete()
        }}
      >
        {orderLines.isPending ? (
          <p>Checking whether this product appears on any order…</p>
        ) : deleteBlocked ? (
          <p>
            {orderLines.data === 1
              ? 'It appears on one order line.'
              : `It appears on ${String(orderLines.data)} order lines.`}{' '}
            Those lines keep the name and price they were bought at, but they point at this
            product — deleting it would leave them pointing at nothing.
          </p>
        ) : (
          <p>
            It has never been ordered, so nothing else refers to it. Any images attached to it
            are removed too; the image files stay in storage.
          </p>
        )}
      </ConfirmDialog>
    </>
  )
}
