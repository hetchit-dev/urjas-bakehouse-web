import { AppwriteException, ID, Query } from 'appwrite'

import { getTables } from '@/lib/appwrite/client'
import { appwriteConfig } from '@/lib/appwrite/config'
import { listAllRows } from '@/lib/appwrite/listAllRows'
import { env } from '@/lib/env'

import { toProduct } from '../schemas'
import type { Product, ProductFlavour, ProductVariant } from '../types'
import type { ProductFormValues } from '../adminSchema'
import { deleteAllProductImages } from './adminImageRepository'
import {
  deleteCakeRelations,
  deriveBasePriceCents,
  listFlavourLinksForProduct,
  listVariantsForProduct,
  saveFlavourLinks,
  saveVariants,
} from './adminCakeRelations'

/**
 * Standard-product reads and writes for the admin panel.
 *
 * ## Why this is not the storefront repository
 *
 * `productRepository` resolves to fixtures when `catalogSource` is
 * `development`, which is right for a shop that has to render before the
 * catalogue is seeded and badly wrong for an editor: an admin who changes a
 * price expects it to reach the bakehouse, not a JavaScript array that resets
 * on refresh. This module always talks to Appwrite. Same reasoning as
 * `adminCategoryRepository` and `orderRepository`.
 *
 * It also reads **every** product, active or not, which the storefront
 * deliberately does not.
 *
 * ## Permissions
 *
 * Nothing here checks whether the caller is an admin, because nothing here
 * could. `products` grants create, update and delete to `Team:admins` only, and
 * Appwrite decides on every request — already verified by attempt: a signed-in
 * non-admin is refused 401 `user_unauthorized` on this table. `RequireAdmin`
 * keeps customers out of the screen; this layer reports the refusal clearly if
 * somebody gets past it.
 */

function productsTable() {
  return { databaseId: appwriteConfig.databaseId, tableId: appwriteConfig.tables.products }
}

/**
 * The columns this screen owns.
 *
 * Deliberately not every column. `badges`, `dietaryTags`, `storageInfo`,
 * `pickupInfo`, `compareAtPriceCents`, `isBestSeller` and the cake-only fields
 * are not on this form, so an update must not send them — writing a default
 * over a value somebody set on another screen is how an edit to the SEO title
 * silently clears a product's dietary tags.
 */
function managedFields(values: ProductFormValues, category: CategoryRef) {
  const isCake = values.type === 'cake'

  return {
    name: values.name,
    slug: values.slug,
    categoryId: category.id,
    // Denormalised so a product grid is one query rather than one per card.
    // Written here because this is the only place that knows both.
    categoryName: category.name,
    categorySlug: category.slug,
    sku: values.sku,
    /*
     * A cake advertises the cheapest weight it actually sells, so the shop's
     * "From $48" is a price somebody can pay. The column stays populated either
     * way, because it is required and because a listing sorts on it.
     */
    basePriceCents: isCake ? deriveBasePriceCents(values.offeredVariants) : values.priceCents,
    shortDescription: values.shortDescription,
    description: values.description,
    trackInventory: values.trackInventory,
    // A cake's stock lives on its weights. Zeroing the product-level numbers
    // keeps them from being mistaken for a second, contradicting count.
    stock: isCake ? 0 : values.stockCount,
    lowStockThreshold: isCake ? 0 : values.lowStockCount,
    ingredients: values.ingredients,
    allergens: values.allergens,
    servingInfo: values.servingInfo,
    isFeatured: values.isFeatured,
    isActive: values.isActive,
    seoTitle: values.seoTitle,
    seoDescription: values.seoDescription,
    allowsMessage: isCake && values.allowsMessage,
    messageMaxLength: isCake && values.allowsMessage ? values.messageLength : 40,
  }
}

export interface CategoryRef {
  id: string
  name: string
  slug: string
}

/** Every product, active or not, newest first. */
export async function listAllProducts(): Promise<readonly Product[]> {
  const rows = await listAllRows(appwriteConfig.tables.products, [Query.orderDesc('$createdAt')])
  // No images, variants or flavours are loaded: the list shows neither, and a
  // related-row query per product would turn one request into forty.
  return rows.map((row) => toProduct(row))
}

export async function getProduct(id: string): Promise<Product | null> {
  try {
    const row = await getTables().getRow({ ...productsTable(), rowId: id })
    return toProduct(row)
  } catch (error) {
    if (error instanceof AppwriteException && error.code === 404) return null
    throw error
  }
}

/**
 * Creates a standard product.
 *
 * Unlike `updateProduct`, this writes the **unmanaged** columns too, with
 * explicit values. The live table was provisioned without column defaults, so
 * an omitted column is stored as `null` rather than as `0`, `false` or `""` —
 * and a null where the row parser expects an array or a boolean is a product
 * that cannot be read back. Writing them once at creation means every row this
 * panel makes is complete.
 */
export async function createProduct(
  values: ProductFormValues,
  category: CategoryRef,
): Promise<Product> {
  const row = await getTables().createRow({
    ...productsTable(),
    rowId: ID.unique(),
    data: {
      ...managedFields(values, category),

      /*
       * `type` is written once and never again. Turning a cake into a standard
       * product would orphan its weights and flavours, and turning a standard
       * product into a cake would leave it with no price; the editor shows the
       * type as fixed text rather than a control for exactly that reason.
       */
      type: values.type,

      // Not on this form. Written once so the row holds no nulls, and left
      // alone by every subsequent update.
      currency: env.currency,
      badges: [],
      dietaryTags: [],
      storageInfo: '',
      pickupInfo: '',
      isBestSeller: false,
      sortOrder: 0,
    },
  })

  const product = toProduct(row)

  if (values.type === 'cake') {
    await saveVariants(product.id, values.offeredVariants)
    await saveFlavourLinks(product.id, values.offeredFlavours)
  }

  return product
}

/**
 * Saves an edited product, and a cake's weights and flavours with it.
 *
 * There is no transaction — Appwrite has none — so the order matters. The
 * product row goes first because everything else points at it, then the weights
 * (which carry the price), then the flavours (which are additive). A save that
 * fails partway leaves a coherent cake rather than a broken one, and the editor
 * refetches so the admin sees what is actually stored.
 */
export async function updateProduct(
  id: string,
  values: ProductFormValues,
  category: CategoryRef,
): Promise<Product> {
  const row = await getTables().updateRow({
    ...productsTable(),
    rowId: id,
    data: managedFields(values, category),
  })

  if (values.type === 'cake') {
    await saveVariants(id, values.offeredVariants)
    await saveFlavourLinks(id, values.offeredFlavours)

    /*
     * The advertised price is derived from the weights, and the weights were
     * only just written. Re-deriving here rather than before means a weight
     * whose creation failed cannot leave the product advertising a price it
     * does not offer.
     */
    const stored = await listVariantsForProduct(id)
    const sellable = stored.filter((variant) => variant.isActive)
    const basePriceCents =
      sellable.length === 0 ? 0 : Math.min(...sellable.map((variant) => variant.priceCents))

    if (basePriceCents !== row.basePriceCents) {
      const corrected = await getTables().updateRow({
        ...productsTable(),
        rowId: id,
        data: { basePriceCents },
      })
      return toProduct(corrected)
    }
  }

  return toProduct(row)
}

/** A product with everything the editor needs, including inactive rows. */
export interface ProductForEditing {
  product: Product
  variants: readonly ProductVariant[]
  flavourLinks: readonly ProductFlavour[]
}

/**
 * Loads a product for editing.
 *
 * Returns the **raw** variant and pairing rows rather than the storefront's
 * resolved shapes, because the admin has to see what a customer does not: a
 * weight that exists but is switched off, a pairing that is currently inactive.
 * The storefront mappers drop both, correctly.
 */
export async function getProductForEditing(id: string): Promise<ProductForEditing | null> {
  const product = await getProduct(id)
  if (product === null) return null

  if (product.type !== 'cake') {
    return { product, variants: [], flavourLinks: [] }
  }

  const [variants, flavourLinks] = await Promise.all([
    listVariantsForProduct(id),
    listFlavourLinksForProduct(id),
  ])

  return { product, variants, flavourLinks }
}

/** Flips one boolean, leaving everything else alone. */
export async function setProductFlag(
  id: string,
  flag: 'isActive' | 'isFeatured',
  value: boolean,
): Promise<Product> {
  const row = await getTables().updateRow({
    ...productsTable(),
    rowId: id,
    data: { [flag]: value },
  })

  return toProduct(row)
}

/**
 * How many order lines reference this product.
 *
 * `Query.limit(1)` because only the total is wanted — Appwrite returns the full
 * count regardless of how many rows come back.
 */
export async function countOrderLines(productId: string): Promise<number> {
  const result = await getTables().listRows({
    databaseId: appwriteConfig.databaseId,
    tableId: appwriteConfig.tables.orderItems,
    queries: [Query.equal('productId', productId), Query.limit(1)],
  })

  return result.total
}

/**
 * Permanently removes a product.
 *
 * ## Refused once it has been sold
 *
 * An order line snapshots the name and price it was bought at, so deleting the
 * product does not corrupt a customer's receipt. What it does destroy is the
 * bakehouse's own ability to ask "what else did this product sell in?" — the
 * `productId` on those lines becomes an id that resolves to nothing, silently.
 * Deactivating achieves everything deletion was wanted for and keeps the
 * history intact, so a sold product is archived rather than deleted.
 *
 * The count is taken here, immediately before the delete, and not only in the
 * dialog that asked. A product could have been ordered between the question and
 * the answer.
 *
 * ## Related rows
 *
 * `product_images` rows belong to the product and nothing else, so they go with
 * it — otherwise the table accumulates rows pointing at an id that no longer
 * exists. A cake's weights and flavour pairings go the same way, and safely:
 * deletion only gets this far once nothing has ever been ordered, so there is
 * no history to preserve. The image *files* are handled by the image manager,
 * which owns their whole lifecycle.
 */
export async function deleteProduct(id: string): Promise<void> {
  const orderLines = await countOrderLines(id)
  if (orderLines > 0) {
    throw new ProductSoldError(orderLines)
  }

  // Rows *and* the files behind them: nothing else references a product's
  // photography, so leaving the files would grow the bucket forever.
  await deleteAllProductImages(id)
  await deleteCakeRelations(id)
  await getTables().deleteRow({ ...productsTable(), rowId: id })
}

/** A product that already appears on an order. */
export class ProductSoldError extends Error {
  readonly orderLineCount: number

  constructor(orderLineCount: number) {
    super(
      orderLineCount === 1
        ? 'This product appears on an order, so it cannot be deleted.'
        : `This product appears on ${String(orderLineCount)} order lines, so it cannot be deleted.`,
    )
    this.name = 'ProductSoldError'
    this.orderLineCount = orderLineCount
  }
}

/** Turns an Appwrite failure into something an administrator can act on. */
export function toProductErrorMessage(error: unknown): string {
  if (error instanceof ProductSoldError) return error.message

  if (error instanceof AppwriteException) {
    if (error.code === 409) {
      return 'Another product already uses that web address. Choose a different one.'
    }
    if (error.code === 401 || error.code === 403) {
      return 'Appwrite refused that change. Your admin access may have been removed — try signing out and back in.'
    }
  }

  return error instanceof Error ? error.message : 'That did not save. Please try again.'
}
