import { AppwriteException, ID, Query } from 'appwrite'

import { getStorage, getTables } from '@/lib/appwrite/client'
import { appwriteConfig } from '@/lib/appwrite/config'
import { listAllRows } from '@/lib/appwrite/listAllRows'
import { toCategory } from '@/features/products/schemas'

import type { Category } from '../types'

/**
 * Category reads and writes for the admin panel.
 *
 * ## Why this is not the storefront repository
 *
 * `categoryRepository` resolves to fixtures when `catalogSource` is
 * `development`, which is right for a shop that has to render before the
 * catalogue is seeded. It would be badly wrong here: an admin who edits a
 * category expects the change to reach the bakehouse, not a JavaScript array
 * that resets on refresh. This module always talks to Appwrite, in every
 * environment, and fails loudly when it is not configured. Same reasoning as
 * `orderRepository`.
 *
 * It also reads **every** category including inactive ones, which the
 * storefront deliberately does not.
 *
 * ## Permissions
 *
 * Nothing here checks whether the caller is an admin, because nothing here
 * could. The `categories` table grants create, update and delete to
 * `Team:admins` only, and Appwrite decides on every request. `RequireAdmin`
 * keeps customers out of the screen; this layer just reports the refusal
 * clearly if somebody gets past it. See docs/APPWRITE_SETUP.md §9.
 *
 * Row security is **off** on this table, so rows carry no per-row permissions —
 * the table-level grant is the whole story, and `createRow` must not send a
 * `permissions` array.
 */

const CATEGORY_FILE_PREFIX = 'cont'

export interface CategoryWrite {
  name: string
  slug: string
  description: string
  imageFileId: string
  imageAlt: string
  isActive: boolean
  sortOrder: number
}

/**
 * Every column, always, including the empty ones.
 *
 * The live table was provisioned without column defaults, so an omitted field
 * is stored as `null` rather than as `0`, `true` or `""`. Sending the whole
 * shape on create and update means a row never holds a null, and clearing a
 * description actually clears it instead of leaving the previous text in place.
 */
function toRowData(input: CategoryWrite): Record<string, unknown> {
  return {
    name: input.name,
    slug: input.slug,
    description: input.description,
    imageFileId: input.imageFileId,
    imageAlt: input.imageAlt,
    isActive: input.isActive,
    sortOrder: input.sortOrder,
  }
}

function table() {
  return {
    databaseId: appwriteConfig.databaseId,
    tableId: appwriteConfig.tables.categories,
  }
}

/** Every category, active and inactive, in display order. */
export async function listAllCategories(): Promise<readonly Category[]> {
  const rows = await listAllRows(appwriteConfig.tables.categories, [Query.orderAsc('sortOrder')])
  return rows.map(toCategory)
}

/**
 * Creates a category at the end of the list.
 *
 * `sortOrder` is assigned here rather than asked for in the form. A number that
 * has to be chosen is a number that gets chosen wrong — two categories at 3,
 * nothing at 1 — and the order is something the bakehouse arranges by looking
 * at the list, not by arithmetic.
 */
export async function createCategory(
  input: Omit<CategoryWrite, 'sortOrder'>,
): Promise<Category> {
  const existing = await listAllCategories()
  const nextSortOrder =
    existing.length === 0 ? 0 : Math.max(...existing.map((category) => category.sortOrder)) + 1

  const row = await getTables().createRow({
    ...table(),
    rowId: ID.unique(),
    data: toRowData({ ...input, sortOrder: nextSortOrder }),
  })

  return toCategory(row)
}

export async function updateCategory(
  id: string,
  input: Omit<CategoryWrite, 'sortOrder'>,
  sortOrder: number,
): Promise<Category> {
  const row = await getTables().updateRow({
    ...table(),
    rowId: id,
    data: toRowData({ ...input, sortOrder }),
  })

  return toCategory(row)
}

/** Flips `isActive`, leaving everything else alone. */
export async function setCategoryActive(id: string, isActive: boolean): Promise<Category> {
  const row = await getTables().updateRow({ ...table(), rowId: id, data: { isActive } })
  return toCategory(row)
}

/**
 * Renumbers the list so that positions are `0…n-1` in the order given.
 *
 * Swapping two neighbours' values would be fewer writes, but only works if the
 * existing numbers are already distinct and contiguous — and nothing guarantees
 * that, since rows created in the Appwrite console all arrive with the same
 * `sortOrder`. Renumbering is idempotent and self-healing: run it once on a
 * list of duplicates and they are duplicates no longer.
 *
 * Only rows whose position actually changed are written.
 */
export async function reorderCategories(orderedIds: readonly string[]): Promise<void> {
  const current = await listAllCategories()
  const bySortOrder = new Map(current.map((category) => [category.id, category.sortOrder]))

  const writes = orderedIds
    .map((id, index) => ({ id, index }))
    .filter(({ id, index }) => bySortOrder.get(id) !== index)

  // Sequential rather than parallel: six categories is not worth a burst of
  // concurrent writes against a rate-limited API, and an ordered failure leaves
  // a state that is easier to reason about.
  for (const { id, index } of writes) {
    await getTables().updateRow({ ...table(), rowId: id, data: { sortOrder: index } })
  }
}

/**
 * How many products point at this category.
 *
 * `Query.limit(1)` because only the total is wanted — Appwrite returns the full
 * count in `total` regardless of how many rows come back, so there is no reason
 * to transfer thirty products to find out there are thirty.
 */
export async function countProductsInCategory(categoryId: string): Promise<number> {
  const result = await getTables().listRows({
    databaseId: appwriteConfig.databaseId,
    tableId: appwriteConfig.tables.products,
    queries: [Query.equal('categoryId', categoryId), Query.limit(1)],
  })

  return result.total
}

/**
 * Permanently removes a category.
 *
 * The product count is re-checked here, immediately before the delete, and not
 * only in the dialog that asked. The count shown to somebody deciding is a
 * snapshot; a product could have been filed into this category from another
 * browser in between. This is the last chance to notice, and a category deleted
 * out from under thirty products leaves them pointing at an id that resolves to
 * nothing.
 *
 * The image file is deliberately left in storage. Deleting it here would take a
 * file that another row might reference, and an orphaned image costs a few
 * kilobytes where a missing one breaks a page.
 */
export async function deleteCategory(id: string): Promise<void> {
  const productCount = await countProductsInCategory(id)

  if (productCount > 0) {
    throw new CategoryInUseError(productCount)
  }

  await getTables().deleteRow({ ...table(), rowId: id })
}

/** A category that still has products filed under it. */
export class CategoryInUseError extends Error {
  readonly productCount: number

  constructor(productCount: number) {
    super(
      productCount === 1
        ? 'One product is still in this category, so it cannot be deleted.'
        : `${String(productCount)} products are still in this category, so it cannot be deleted.`,
    )
    this.name = 'CategoryInUseError'
    this.productCount = productCount
  }
}

/* -------------------------------------------------------------------------- */
/*  Images                                                                    */
/* -------------------------------------------------------------------------- */

/** What the bucket accepts, and what a category tile can actually display. */
export const CATEGORY_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif']
export const CATEGORY_IMAGE_MAX_BYTES = 10_000_000

/**
 * Uploads a category image and returns its file id.
 *
 * The id is prefixed `cont-` because the free plan allows one bucket, so
 * product, content and brand files share it and the prefix is what tells them
 * apart. See docs/APPWRITE_SETUP.md §7.
 *
 * Type and size are checked before the request as a courtesy — the bucket
 * enforces both, but a rejection that arrives after a 9MB upload is a poor way
 * to learn the limit.
 */
export async function uploadCategoryImage(file: File): Promise<string> {
  if (!CATEGORY_IMAGE_TYPES.includes(file.type)) {
    throw new Error('Choose a JPG, PNG, WebP or AVIF image.')
  }

  if (file.size > CATEGORY_IMAGE_MAX_BYTES) {
    throw new Error('That image is larger than 10 MB. Please use a smaller file.')
  }

  const fileId = `${CATEGORY_FILE_PREFIX}-${crypto.randomUUID().replaceAll('-', '').slice(0, 24)}`

  const created = await getStorage().createFile({
    bucketId: appwriteConfig.buckets.contentImages,
    fileId,
    file,
  })

  return created.$id
}

/**
 * Turns an Appwrite failure into something an administrator can act on.
 *
 * The generic mapper in `lib/appwrite/errors` speaks to customers; these are
 * the two failures that are specific to editing a category, and both have an
 * obvious fix that is worth naming.
 */
export function toCategoryErrorMessage(error: unknown): string {
  if (error instanceof CategoryInUseError) return error.message

  if (error instanceof AppwriteException) {
    if (error.code === 409) {
      return 'Another category already uses that web address. Choose a different one.'
    }
    if (error.code === 401 || error.code === 403) {
      return 'Appwrite refused that change. Your admin access may have been removed — try signing out and back in.'
    }
  }

  return error instanceof Error ? error.message : 'That did not save. Please try again.'
}
