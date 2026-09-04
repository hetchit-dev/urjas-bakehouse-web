import { ID, Query } from 'appwrite'

import { getTables } from '@/lib/appwrite/client'
import { appwriteConfig } from '@/lib/appwrite/config'
import { listAllRows } from '@/lib/appwrite/listAllRows'

import { toProductFlavour, toProductVariant } from '../schemas'
import type { ProductFlavour, ProductVariant } from '../types'
import type { FlavourInput, VariantInput } from '../adminSchema'

/**
 * Writing a cake's weight tiers and flavour pairings.
 *
 * ## There is no transaction
 *
 * Appwrite has no multi-row transaction, so saving a cake is a product write
 * followed by a handful of variant and flavour writes. If one of the later ones
 * fails — the network drops, a permission is revoked mid-save — the earlier
 * ones stand. That is not hidden: the caller reports which part failed, and the
 * editor refetches, so what the admin sees afterwards is what is actually
 * stored rather than what they typed.
 *
 * The writes are ordered so that a partial failure leaves something coherent:
 * the product row first (it is what everything else points at), then variants
 * (which carry the price), then flavours (which are additive). A cake that ends
 * up with its weights but not its new flavour is still a sellable cake.
 *
 * ## Un-offering a weight does not always delete it
 *
 * A weight that has never been ordered is deleted outright. One that appears on
 * an order is **kept and switched off** instead: `order_items` snapshots the
 * label, the weight and the price it was bought at, but it also stores the
 * `variantId`, and deleting the row would leave that pointing at nothing. Since
 * the storefront only offers active variants, deactivating removes it from sale
 * just as completely — with the history intact. The same rule applies to
 * flavour pairings.
 */

function table(tableId: string) {
  return { databaseId: appwriteConfig.databaseId, tableId }
}

const VARIANTS = appwriteConfig.tables.productVariants
const FLAVOURS = appwriteConfig.tables.productFlavours

export async function listVariantsForProduct(
  productId: string,
): Promise<readonly ProductVariant[]> {
  const rows = await listAllRows(VARIANTS, [Query.equal('productId', productId)])
  return rows.map(toProductVariant).sort((a, b) => a.weightGrams - b.weightGrams)
}

export async function listFlavourLinksForProduct(
  productId: string,
): Promise<readonly ProductFlavour[]> {
  const rows = await listAllRows(FLAVOURS, [Query.equal('productId', productId)])
  return rows.map(toProductFlavour).sort((a, b) => a.sortOrder - b.sortOrder)
}

/** Whether any order line references this variant or flavour. */
async function isReferencedByAnOrder(field: 'variantId' | 'flavourId', id: string) {
  if (id.length === 0) return false

  const result = await getTables().listRows({
    databaseId: appwriteConfig.databaseId,
    tableId: appwriteConfig.tables.orderItems,
    queries: [Query.equal(field, id), Query.limit(1)],
  })

  return result.total > 0
}

/**
 * The price a cake advertises.
 *
 * The cheapest weight that is actually for sale, so the shop's "From $48" is a
 * price somebody can really pay. `0` when nothing is available, which the
 * storefront renders as unavailable rather than as free.
 */
export function deriveBasePriceCents(variants: readonly VariantInput[]): number {
  const sellable = variants.filter((variant) => variant.isActive)
  if (sellable.length === 0) return 0
  return Math.min(...sellable.map((variant) => variant.priceCents))
}

/** Creates, updates and removes variant rows so they match the form. */
export async function saveVariants(
  productId: string,
  offered: readonly VariantInput[],
): Promise<void> {
  const tables = getTables()
  const existing = await listVariantsForProduct(productId)
  const keptIds = new Set(offered.map((variant) => variant.variantId).filter((id) => id.length > 0))

  for (const [index, variant] of offered.entries()) {
    const data = {
      productId,
      // The column is an Appwrite enum, which stores its values as strings.
      weightGrams: String(variant.weightGrams),
      priceCents: variant.priceCents,
      sku: variant.sku,
      stock: variant.stock,
      isActive: variant.isActive,
      sortOrder: index,
    }

    if (variant.variantId.length > 0) {
      await tables.updateRow({ ...table(VARIANTS), rowId: variant.variantId, data })
    } else {
      const created = await tables.createRow({
        ...table(VARIANTS),
        rowId: ID.unique(),
        data,
      })
      keptIds.add(created.$id)
    }
  }

  for (const variant of existing) {
    if (keptIds.has(variant.id)) continue

    if (await isReferencedByAnOrder('variantId', variant.id)) {
      await tables.updateRow({
        ...table(VARIANTS),
        rowId: variant.id,
        data: { isActive: false },
      })
    } else {
      await tables.deleteRow({ ...table(VARIANTS), rowId: variant.id })
    }
  }
}

/** Creates, updates and removes flavour pairings so they match the form. */
export async function saveFlavourLinks(
  productId: string,
  offered: readonly FlavourInput[],
): Promise<void> {
  const tables = getTables()
  const existing = await listFlavourLinksForProduct(productId)
  const keptIds = new Set(
    offered.map((flavour) => flavour.productFlavourId).filter((id) => id.length > 0),
  )

  for (const [index, flavour] of offered.entries()) {
    const data = {
      productId,
      flavourId: flavour.flavourId,
      priceDeltaCents: flavour.priceDeltaCents,
      isDefault: flavour.isDefault,
      isActive: flavour.isActive,
      sortOrder: index,
    }

    if (flavour.productFlavourId.length > 0) {
      await tables.updateRow({ ...table(FLAVOURS), rowId: flavour.productFlavourId, data })
    } else {
      const created = await tables.createRow({ ...table(FLAVOURS), rowId: ID.unique(), data })
      keptIds.add(created.$id)
    }
  }

  for (const link of existing) {
    if (keptIds.has(link.id)) continue

    if (await isReferencedByAnOrder('flavourId', link.flavourId)) {
      await tables.updateRow({ ...table(FLAVOURS), rowId: link.id, data: { isActive: false } })
    } else {
      await tables.deleteRow({ ...table(FLAVOURS), rowId: link.id })
    }
  }
}

/**
 * Removes every variant and pairing belonging to a product.
 *
 * Called when a product is deleted, which only happens once it has been
 * established that nothing has ever been ordered from it — so there is no
 * history to preserve here either.
 */
export async function deleteCakeRelations(productId: string): Promise<void> {
  const tables = getTables()

  for (const variant of await listVariantsForProduct(productId)) {
    await tables.deleteRow({ ...table(VARIANTS), rowId: variant.id })
  }

  for (const link of await listFlavourLinksForProduct(productId)) {
    await tables.deleteRow({ ...table(FLAVOURS), rowId: link.id })
  }
}
