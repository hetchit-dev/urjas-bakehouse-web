import { AppwriteException, ID, Query } from 'appwrite'

import { getTables } from '@/lib/appwrite/client'
import { appwriteConfig } from '@/lib/appwrite/config'
import { listAllRows } from '@/lib/appwrite/listAllRows'
import { env } from '@/lib/env'

import { toProduct } from '../schemas'
import type { Product } from '../types'
import type { ProductFormValues } from '../adminSchema'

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
  return {
    name: values.name,
    slug: values.slug,
    categoryId: category.id,
    // Denormalised so a product grid is one query rather than one per card.
    // Written here because this is the only place that knows both.
    categoryName: category.name,
    categorySlug: category.slug,
    sku: values.sku,
    basePriceCents: values.price,
    shortDescription: values.shortDescription,
    description: values.description,
    trackInventory: values.trackInventory,
    stock: values.stock,
    lowStockThreshold: values.lowStockThreshold,
    ingredients: values.ingredients,
    allergens: values.allergens,
    servingInfo: values.servingInfo,
    isFeatured: values.isFeatured,
    isActive: values.isActive,
    seoTitle: values.seoTitle,
    seoDescription: values.seoDescription,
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

      // Not on this form. Written once so the row holds no nulls, and left
      // alone by every subsequent update.
      type: 'standard',
      currency: env.currency,
      badges: [],
      dietaryTags: [],
      storageInfo: '',
      pickupInfo: '',
      isBestSeller: false,
      sortOrder: 0,
      // Cake-only. A brownie has nowhere to pipe a message.
      allowsMessage: false,
      messageMaxLength: 40,
    },
  })

  return toProduct(row)
}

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

  return toProduct(row)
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
 * exists, and the images screen inherits a mess it did not make. The image
 * *files* are left in storage, for the same reason category images are: a file
 * another row might reference is not this function's to delete.
 */
export async function deleteProduct(id: string): Promise<void> {
  const orderLines = await countOrderLines(id)
  if (orderLines > 0) {
    throw new ProductSoldError(orderLines)
  }

  const images = await listAllRows(appwriteConfig.tables.productImages, [
    Query.equal('productId', id),
  ])

  // `listAllRows` returns `unknown[]` on purpose — a row is not typed until a
  // schema has parsed it. Only the id is needed here, so it is read and
  // narrowed rather than parsing rows that are about to be deleted.
  for (const image of images) {
    const rowId = (image as { $id?: unknown }).$id
    if (typeof rowId !== 'string') continue

    await getTables().deleteRow({
      databaseId: appwriteConfig.databaseId,
      tableId: appwriteConfig.tables.productImages,
      rowId,
    })
  }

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
