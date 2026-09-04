import { AppwriteException, ID, Query } from 'appwrite'

import { getTables } from '@/lib/appwrite/client'
import { appwriteConfig } from '@/lib/appwrite/config'
import { listAllRows, renumberRows } from '@/lib/appwrite/listAllRows'
import { toCakeFlavour } from '@/features/products/schemas'
import type { CakeFlavour } from '@/features/products/types'

import type { FlavourFormValues } from '../adminSchema'

/**
 * The global cake-flavour library.
 *
 * ## Why flavours are a library and not a field on the cake
 *
 * "Belgian Chocolate" is one thing the bakehouse makes, offered by several
 * cakes. Storing the name on each cake would mean renaming it in six places and
 * getting it wrong in one, and a customer comparing two cakes would see two
 * spellings of the same flavour.
 *
 * What is *not* global is which cakes offer it, and what it costs on each —
 * that lives on the `product_flavours` join row, because pistachio may add $4
 * to a small cake and $8 to a large one. Nothing here forces two cakes to offer
 * the same set.
 *
 * Always Appwrite, in every environment, for the same reason the other admin
 * repositories are. Enforcement is the `cake_flavours` table's own permissions:
 * create, update and delete are granted to `Team:admins` alone.
 */

function table() {
  return { databaseId: appwriteConfig.databaseId, tableId: appwriteConfig.tables.cakeFlavours }
}

function toRowData(values: FlavourFormValues, sortOrder: number): Record<string, unknown> {
  return {
    name: values.name,
    slug: values.slug,
    description: values.description,
    isActive: values.isActive,
    sortOrder,
  }
}

/** Every flavour, active or not, in display order. */
export async function listAllFlavours(): Promise<readonly CakeFlavour[]> {
  const rows = await listAllRows(appwriteConfig.tables.cakeFlavours, [Query.orderAsc('sortOrder')])
  return rows.map(toCakeFlavour)
}

export async function createFlavour(values: FlavourFormValues): Promise<CakeFlavour> {
  const existing = await listAllFlavours()
  const nextSortOrder =
    existing.length === 0 ? 0 : Math.max(...existing.map((flavour) => flavour.sortOrder)) + 1

  const row = await getTables().createRow({
    ...table(),
    rowId: ID.unique(),
    data: toRowData(values, nextSortOrder),
  })

  return toCakeFlavour(row)
}

export async function updateFlavour(
  id: string,
  values: FlavourFormValues,
  sortOrder: number,
): Promise<CakeFlavour> {
  const row = await getTables().updateRow({
    ...table(),
    rowId: id,
    data: toRowData(values, sortOrder),
  })

  return toCakeFlavour(row)
}

export async function setFlavourActive(id: string, isActive: boolean): Promise<CakeFlavour> {
  const row = await getTables().updateRow({ ...table(), rowId: id, data: { isActive } })
  return toCakeFlavour(row)
}

export async function reorderFlavours(orderedIds: readonly string[]): Promise<void> {
  const current = await listAllFlavours()

  await renumberRows(
    appwriteConfig.tables.cakeFlavours,
    orderedIds,
    new Map(current.map((flavour) => [flavour.id, flavour.sortOrder])),
  )
}

/** How many cakes offer this flavour. */
export async function countCakesUsingFlavour(flavourId: string): Promise<number> {
  const result = await getTables().listRows({
    databaseId: appwriteConfig.databaseId,
    tableId: appwriteConfig.tables.productFlavours,
    queries: [Query.equal('flavourId', flavourId), Query.limit(1)],
  })

  return result.total
}

/**
 * Permanently removes a flavour.
 *
 * Refused while any cake still offers it. Deleting it would leave those
 * `product_flavours` rows pointing at a flavour that no longer exists — and
 * because the storefront resolves the name through that join, the cake would
 * quietly offer a nameless option. Deactivating hides the flavour from new
 * cakes and from the shop while leaving the pairings intact, which is what
 * deletion was almost always wanted for.
 *
 * Re-counted here, immediately before the delete, because a cake may have taken
 * the flavour up between the question and the answer.
 */
export async function deleteFlavour(id: string): Promise<void> {
  const inUse = await countCakesUsingFlavour(id)
  if (inUse > 0) throw new FlavourInUseError(inUse)

  await getTables().deleteRow({ ...table(), rowId: id })
}

export class FlavourInUseError extends Error {
  readonly cakeCount: number

  constructor(cakeCount: number) {
    super(
      cakeCount === 1
        ? 'One cake still offers this flavour, so it cannot be deleted.'
        : `${String(cakeCount)} cakes still offer this flavour, so it cannot be deleted.`,
    )
    this.name = 'FlavourInUseError'
    this.cakeCount = cakeCount
  }
}

export function toFlavourErrorMessage(error: unknown): string {
  if (error instanceof FlavourInUseError) return error.message

  if (error instanceof AppwriteException) {
    if (error.code === 409) {
      return 'Another flavour already uses that short code. Choose a different one.'
    }
    if (error.code === 401 || error.code === 403) {
      return 'Appwrite refused that change. Your admin access may have been removed — try signing out and back in.'
    }
  }

  return error instanceof Error ? error.message : 'That did not save. Please try again.'
}
