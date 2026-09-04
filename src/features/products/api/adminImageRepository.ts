import { ID, Query } from 'appwrite'

import { getTables } from '@/lib/appwrite/client'
import { appwriteConfig } from '@/lib/appwrite/config'
import { listAllRows, renumberRows } from '@/lib/appwrite/listAllRows'
import { deleteImageFile, uploadImage } from '@/lib/appwrite/uploadImage'
import type { UploadOptions } from '@/lib/appwrite/uploadImage'

import { toProductImage } from '../schemas'
import type { ProductImage } from '../types'

/**
 * Product photography: the `product_images` rows and the files behind them.
 *
 * ## Who may do what
 *
 * Reading is public — `product_images` is `read("any")` and so is the
 * `bakehouse-media` bucket, because a shop nobody can see the pictures in is
 * not a shop. Creating, updating and deleting are granted to `Team:admins`
 * alone, on both the table and the bucket, and Appwrite checks that server-side
 * on every request. Nothing in this module performs an authorisation check,
 * because nothing in a browser could. See docs/APPWRITE_SETUP.md §7.
 *
 * ## Rows and files are deleted together, in that order
 *
 * Every file here was uploaded by this module and is referenced by exactly one
 * row, so leaving files behind would grow the bucket forever on a plan with two
 * gigabytes. The row goes first: a row pointing at a missing file renders as a
 * broken image, while a file with no row is a few kilobytes nobody sees. If
 * only one of the two can succeed, that is the one to be left with.
 *
 * This is the opposite of the category image field, deliberately. There the id
 * is a value in a form that somebody could in principle have pasted; here this
 * module owns the whole lifecycle.
 */

const IMAGES = appwriteConfig.tables.productImages

function table() {
  return { databaseId: appwriteConfig.databaseId, tableId: IMAGES }
}

/** Every image for a product, in display order. */
export async function listProductImages(productId: string): Promise<readonly ProductImage[]> {
  const rows = await listAllRows(IMAGES, [Query.equal('productId', productId)])
  return rows.map(toProductImage).sort((a, b) => a.sortOrder - b.sortOrder)
}

export interface AddImageInput {
  productId: string
  file: File
  alt: string
}

/**
 * Uploads a file and records it against the product.
 *
 * The first image a product gets becomes its primary one automatically. Making
 * somebody choose a primary when there is only one candidate is a question with
 * one answer, and a product whose primary was never set shows no picture in the
 * shop at all.
 *
 * If the row fails to write after the file went up, the file is removed again —
 * otherwise a failed add would leave an orphan nothing references and nobody
 * knows about.
 */
export async function addProductImage(
  input: AddImageInput,
  options: UploadOptions = {},
): Promise<ProductImage> {
  const existing = await listProductImages(input.productId)

  // `prod-` marks this as product photography inside the one shared bucket.
  const fileId = await uploadImage('prod', input.file, options)

  try {
    const row = await getTables().createRow({
      ...table(),
      rowId: ID.unique(),
      data: {
        productId: input.productId,
        fileId,
        alt: input.alt,
        sortOrder: existing.length,
        isPrimary: existing.length === 0,
      },
    })

    return toProductImage(row)
  } catch (error) {
    await deleteImageFile(fileId).catch(() => undefined)
    throw error
  }
}

export async function updateImageAlt(imageId: string, alt: string): Promise<ProductImage> {
  const row = await getTables().updateRow({ ...table(), rowId: imageId, data: { alt } })
  return toProductImage(row)
}

/**
 * Makes one image the product's primary.
 *
 * Every other image is cleared first, so the "only one primary" rule is
 * restored rather than assumed — rows created in the Appwrite console can
 * easily have two, and this is the operation that can fix it.
 */
export async function setPrimaryImage(productId: string, imageId: string): Promise<void> {
  const tables = getTables()
  const images = await listProductImages(productId)

  for (const image of images) {
    const shouldBePrimary = image.id === imageId
    if (image.isPrimary === shouldBePrimary) continue

    await tables.updateRow({ ...table(), rowId: image.id, data: { isPrimary: shouldBePrimary } })
  }
}

export async function reorderProductImages(
  productId: string,
  orderedIds: readonly string[],
): Promise<void> {
  const images = await listProductImages(productId)

  await renumberRows(
    IMAGES,
    orderedIds,
    new Map(images.map((image) => [image.id, image.sortOrder])),
  )
}

/**
 * Removes an image, row and file.
 *
 * When the primary is deleted the next image in order takes over, so a product
 * with photography never ends up showing the placeholder because the one image
 * marked primary was the one removed.
 */
export async function deleteProductImage(productId: string, imageId: string): Promise<void> {
  const images = await listProductImages(productId)
  const target = images.find((image) => image.id === imageId)
  if (!target) return

  await getTables().deleteRow({ ...table(), rowId: imageId })
  await deleteImageFile(target.fileId).catch(() => undefined)

  const remaining = images.filter((image) => image.id !== imageId)

  if (target.isPrimary && remaining.length > 0) {
    const next = remaining[0]
    if (next) await setPrimaryImage(productId, next.id)
  }

  await reorderProductImages(
    productId,
    remaining.map((image) => image.id),
  )
}

/**
 * Removes every image belonging to a product, files included.
 *
 * Called when a product is deleted, which only happens once nothing has ever
 * been ordered from it.
 */
export async function deleteAllProductImages(productId: string): Promise<void> {
  const tables = getTables()

  for (const image of await listProductImages(productId)) {
    await tables.deleteRow({ ...table(), rowId: image.id })
    await deleteImageFile(image.fileId).catch(() => undefined)
  }
}
