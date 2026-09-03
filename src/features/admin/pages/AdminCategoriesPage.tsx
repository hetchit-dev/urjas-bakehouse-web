import { useState } from 'react'

import { ContentImage } from '@/components/media'
import { Button, ConfirmDialog, DataTable, StatusBadge } from '@/components/ui'
import type { DataTableColumn } from '@/components/ui'
import {
  toCategoryErrorMessage,
} from '@/features/categories/api/adminCategoryRepository'
import {
  useAdminCategories,
  useCreateCategory,
  useDeleteCategory,
  useProductCount,
  useReorderCategories,
  useSetCategoryActive,
  useUpdateCategory,
} from '@/features/categories/api/adminQueries'
import { CategoryFormDialog } from '@/features/categories/components/admin/CategoryFormDialog'
import type { CategoryFormValues } from '@/features/categories/adminSchema'
import { defaultImageAlt } from '@/features/categories/adminSchema'
import type { Category } from '@/features/categories/types'

import { AdminPageHeader } from '../components/AdminPageHeader'

import './admin-categories.css'

/**
 * `/admin/categories` — the shop's grouping, managed.
 *
 * ## Order is moved, not typed
 *
 * There is no "sort order" number on the form. A position that has to be
 * entered is a position that gets entered wrong — two categories at 3, nothing
 * at 1 — and the bakehouse arranges this list by looking at it, not by
 * arithmetic. Move up and move down write the whole sequence as `0…n-1`, which
 * also repairs any duplicate positions left behind by rows created in the
 * Appwrite console.
 *
 * ## Two different destructive actions
 *
 * **Deactivating** hides a category from the shop and can be undone in one
 * click, so it asks once and says how many products go with it.
 *
 * **Deleting** cannot be undone, and is refused outright while any product
 * still points at the category — a deleted category leaves its products
 * referencing an id that resolves to nothing, and the products screen has no
 * way to show them. The dialog counts the products when it opens rather than
 * trusting the page's data, and the repository counts again immediately before
 * the delete, because somebody in another browser may have filed a product into
 * this category in between.
 */
export function AdminCategoriesPage() {
  const categories = useAdminCategories()

  const create = useCreateCategory()
  const update = useUpdateCategory()
  const setActive = useSetCategoryActive()
  const reorder = useReorderCategories()
  const remove = useDeleteCategory()

  const [editing, setEditing] = useState<Category | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const [deactivating, setDeactivating] = useState<Category | null>(null)
  const [deleting, setDeleting] = useState<Category | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const rows = categories.data ?? []
  const deleteProductCount = useProductCount(deleting?.id ?? null)

  function openCreate() {
    setEditing(null)
    setFormError(null)
    setFormOpen(true)
  }

  function openEdit(category: Category) {
    setEditing(category)
    setFormError(null)
    setFormOpen(true)
  }

  function closeForm() {
    setFormOpen(false)
    setFormError(null)
  }

  async function handleSubmit(values: CategoryFormValues) {
    setFormError(null)

    /*
     * A picture with no description written by hand still gets one, derived
     * from the name. It is a weak description, but "Cheesecakes from Urja's
     * Bakehouse" tells somebody more than silence does, and the column is never
     * left holding nothing.
     */
    const input = {
      ...values,
      imageAlt:
        values.imageAlt.trim().length > 0 ? values.imageAlt.trim() : defaultImageAlt(values.name),
    }

    try {
      if (editing) {
        await update.mutateAsync({ id: editing.id, input, sortOrder: editing.sortOrder })
      } else {
        await create.mutateAsync(input)
      }
      closeForm()
    } catch (error) {
      setFormError(toCategoryErrorMessage(error))
    }
  }

  async function handleMove(index: number, direction: -1 | 1) {
    const target = index + direction
    if (target < 0 || target >= rows.length) return

    const next = [...rows]
    const moved = next[index]
    const displaced = next[target]
    if (!moved || !displaced) return

    next[index] = displaced
    next[target] = moved

    setActionError(null)
    try {
      await reorder.mutateAsync(next.map((category) => category.id))
    } catch (error) {
      setActionError(toCategoryErrorMessage(error))
    }
  }

  async function handleActivate(category: Category) {
    setActionError(null)
    try {
      await setActive.mutateAsync({ id: category.id, isActive: true })
    } catch (error) {
      setActionError(toCategoryErrorMessage(error))
    }
  }

  async function confirmDeactivate() {
    if (!deactivating) return
    setActionError(null)

    try {
      await setActive.mutateAsync({ id: deactivating.id, isActive: false })
      setDeactivating(null)
    } catch (error) {
      setActionError(toCategoryErrorMessage(error))
    }
  }

  async function confirmDelete() {
    if (!deleting) return
    setActionError(null)

    try {
      await remove.mutateAsync(deleting.id)
      setDeleting(null)
    } catch (error) {
      setActionError(toCategoryErrorMessage(error))
    }
  }

  const busy = reorder.isPending || setActive.isPending || remove.isPending

  const columns: readonly DataTableColumn<Category>[] = [
    {
      key: 'name',
      header: 'Category',
      render: (category) => (
        <div className="admin-categories__identity">
          <span className="admin-categories__thumb">
            <ContentImage
              {...(category.imageFileId !== undefined ? { fileId: category.imageFileId } : {})}
              /*
               * The description is read here, unlike on the storefront tile
               * where the surrounding link already announces the name. This is
               * a table cell; nothing else in it describes the picture.
               */
              alt={category.imageFileId !== undefined ? category.imageAlt : ''}
              ratio="square"
              rounded="sm"
              placeholderLabel={false}
            />
          </span>
          <span className="admin-categories__text">
            <span className="admin-categories__name">{category.name}</span>
            <span className="admin-categories__slug">/shop/{category.slug}</span>
          </span>
        </div>
      ),
    },
    {
      key: 'description',
      header: 'Description',
      priority: 'secondary',
      render: (category) =>
        category.description ?? <span className="admin-categories__muted">None</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (category) =>
        category.isActive ? (
          <StatusBadge intent="success" size="sm">
            In the shop
          </StatusBadge>
        ) : (
          <StatusBadge intent="neutral" size="sm">
            Hidden
          </StatusBadge>
        ),
    },
    {
      key: 'order',
      header: 'Order',
      align: 'end',
      render: (category) => {
        const index = rows.indexOf(category)

        return (
          <div className="admin-categories__order">
            <button
              type="button"
              className="admin-categories__move"
              disabled={index === 0 || busy}
              aria-label={`Move ${category.name} up`}
              onClick={() => {
                void handleMove(index, -1)
              }}
            >
              ↑
            </button>
            <span className="admin-categories__position">{index + 1}</span>
            <button
              type="button"
              className="admin-categories__move"
              disabled={index === rows.length - 1 || busy}
              aria-label={`Move ${category.name} down`}
              onClick={() => {
                void handleMove(index, 1)
              }}
            >
              ↓
            </button>
          </div>
        )
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'end',
      render: (category) => (
        <div className="admin-categories__actions">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              openEdit(category)
            }}
          >
            Edit
          </Button>

          {category.isActive ? (
            <Button
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={() => {
                setActionError(null)
                setDeactivating(category)
              }}
            >
              Hide
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={() => {
                void handleActivate(category)
              }}
            >
              Show
            </Button>
          )}

          <Button
            variant="ghost"
            size="sm"
            disabled={busy}
            onClick={() => {
              setActionError(null)
              setDeleting(category)
            }}
          >
            Delete
          </Button>
        </div>
      ),
    },
  ]

  const deleteBlocked = (deleteProductCount.data ?? 0) > 0

  return (
    <>
      <AdminPageHeader
        title="Categories"
        description="How the shop is grouped for customers browsing the storefront."
        actions={<Button onClick={openCreate}>New category</Button>}
      />

      {actionError ? (
        <p className="admin-categories__error" role="alert">
          {actionError}
        </p>
      ) : null}

      <DataTable
        caption="Categories"
        columns={columns}
        rows={rows}
        getRowId={(category) => category.id}
        isPending={categories.isPending}
        isError={categories.isError}
        error={categories.error}
        onRetry={() => {
          void categories.refetch()
        }}
        emptyTitle="No categories yet"
        emptyDescription="Categories are how the shop page is grouped. Create the first one to get started."
        emptyAction={<Button onClick={openCreate}>New category</Button>}
      />

      <CategoryFormDialog
        open={formOpen}
        category={editing}
        siblings={rows.filter((category) => category.id !== editing?.id)}
        submitting={create.isPending || update.isPending}
        error={formError}
        onClose={closeForm}
        onSubmit={handleSubmit}
      />

      <ConfirmDialog
        open={deactivating !== null}
        title={`Hide ${deactivating?.name ?? 'this category'}?`}
        description="Customers will no longer see this category anywhere in the shop."
        confirmLabel="Hide category"
        busyLabel="Hiding"
        busy={setActive.isPending}
        error={actionError}
        onCancel={() => {
          setDeactivating(null)
        }}
        onConfirm={() => {
          void confirmDeactivate()
        }}
      >
        <p>
          Nothing is deleted. Products stay in the category, and showing it again puts everything
          back exactly as it was.
        </p>
      </ConfirmDialog>

      <ConfirmDialog
        open={deleting !== null}
        title={
          deleteBlocked
            ? `${deleting?.name ?? 'This category'} is still in use`
            : `Delete ${deleting?.name ?? 'this category'}?`
        }
        description={
          deleteBlocked
            ? 'Move its products to another category first, or hide it instead.'
            : 'This cannot be undone.'
        }
        confirmLabel={deleteBlocked ? 'Hide it instead' : 'Delete category'}
        busyLabel={deleteBlocked ? 'Hiding' : 'Deleting'}
        tone={deleteBlocked ? 'primary' : 'danger'}
        busy={remove.isPending || setActive.isPending}
        error={actionError}
        onCancel={() => {
          setDeleting(null)
        }}
        onConfirm={() => {
          if (deleteBlocked && deleting) {
            const category = deleting
            setDeleting(null)
            setDeactivating(category)
            return
          }
          void confirmDelete()
        }}
      >
        {deleteProductCount.isPending ? (
          <p>Checking whether any products are still in this category…</p>
        ) : deleteBlocked ? (
          <p>
            {deleteProductCount.data === 1
              ? 'One product is still filed here.'
              : `${String(deleteProductCount.data)} products are still filed here.`}{' '}
            Deleting the category would leave them pointing at something that no longer exists.
          </p>
        ) : (
          <p>
            No products are in this category, so nothing else is affected. Its picture stays in
            storage and can be removed in the Appwrite console.
          </p>
        )}
      </ConfirmDialog>
    </>
  )
}
