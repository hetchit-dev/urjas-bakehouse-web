import { Query } from 'appwrite'

import { appwriteConfig } from '@/lib/appwrite/config'
import { listAllRows } from '@/lib/appwrite/listAllRows'
import {
  resolveFlavour,
  toCakeFlavour,
  toProduct,
  toProductFlavour,
  toProductImage,
  toProductSummary,
} from '../schemas'
import type { CakeFlavour, Product, ProductImage, ProductSummary, ProductVariant } from '../types'
import { toProductVariant } from '../schemas'

import type { ProductRepository } from './productRepository'

const { tables } = appwriteConfig

/** Groups rows by the id they belong to, so a listing needs three reads, not 3N. */
function groupBy<T>(items: readonly T[], key: (item: T) => string): Map<string, T[]> {
  const map = new Map<string, T[]>()
  for (const item of items) {
    const existing = map.get(key(item))
    if (existing) existing.push(item)
    else map.set(key(item), [item])
  }
  return map
}

/**
 * Reads the catalogue from Appwrite.
 *
 * ## Why the whole catalogue in one query
 *
 * `listAll` fetches every active product once and the listing filters and sorts
 * it in the browser. For a boutique bakery — tens of products, not tens of
 * thousands — that is the better trade: filtering is instant with no network
 * round trip, and `/shop` and `/shop/:category` share a single cache entry
 * instead of issuing a request per category.
 *
 * It is also three requests rather than 3N: products, then every primary image,
 * then every active variant, joined in memory. Fetching each product's images
 * individually would be the classic N+1.
 *
 * When the catalogue outgrows this — a few hundred products, say — the change
 * is confined to this file and `queries.ts`: move the filter into `Query`
 * clauses and page the results. No component reads Appwrite directly.
 */
export const appwriteProductRepository: ProductRepository = {
  async listAll() {
    const [productRows, imageRows, variantRows] = await Promise.all([
      listAllRows(tables.products, [Query.equal('isActive', true), Query.orderAsc('sortOrder')]),
      listAllRows(tables.productImages, [Query.equal('isPrimary', true)]),
      listAllRows(tables.productVariants, [Query.equal('isActive', true)]),
    ])

    const images: ProductImage[] = imageRows.map(toProductImage)
    const variants: ProductVariant[] = variantRows.map(toProductVariant)

    const imagesByProduct = groupBy(images, (image) => image.productId)
    const variantsByProduct = groupBy(variants, (variant) => variant.productId)

    return productRows.map((row) => {
      const id = (row as { $id: string }).$id
      const primaryImage = imagesByProduct.get(id)?.[0]

      return toProductSummary(row, {
        variants: variantsByProduct.get(id) ?? [],
        ...(primaryImage ? { primaryImage } : {}),
      })
    })
  },

  async listByCategory(categorySlug, limit) {
    const all = await this.listAll()
    const items = all.filter((product) => product.categorySlug === categorySlug)
    return limit === undefined ? items : items.slice(0, limit)
  },

  async listBestSellers(limit) {
    const all = await this.listAll()
    const items = all.filter((product) => product.isBestSeller)
    return limit === undefined ? items : items.slice(0, limit)
  },

  async listHighlights(limit) {
    const all = await this.listAll()
    const items = all.filter((product) => product.availability !== 'sold_out')
    return limit === undefined ? items : items.slice(0, limit)
  },

  async getBySlug(slug) {
    const all = await this.listAll()
    return all.find((product) => product.slug === slug) ?? null
  },

  /**
   * Loads one product with everything the detail page needs.
   *
   * Deliberately not derived from `listAll`: a detail page needs the
   * description, every image and — for a cake — its variants and flavours, none
   * of which a listing carries. Reading them for the whole catalogue to serve
   * one page would be wasteful.
   */
  async getDetailBySlug(slug): Promise<Product | null> {
    const productRows = await listAllRows(
      tables.products,
      [Query.equal('slug', slug), Query.equal('isActive', true)],
      // `max`, not Query.limit — listAllRows appends its own page-size limit,
      // and two limit clauses in one request is unspecified behaviour.
      { max: 1 },
    )

    const row = productRows[0]
    if (row === undefined) return null

    const productId = (row as { $id: string }).$id
    const type = (row as { type?: string }).type

    const [imageRows, variantRows, linkRows] = await Promise.all([
      listAllRows(tables.productImages, [Query.equal('productId', productId)]),
      type === 'cake'
        ? listAllRows(tables.productVariants, [
            Query.equal('productId', productId),
            Query.equal('isActive', true),
          ])
        : Promise.resolve([]),
      type === 'cake'
        ? listAllRows(tables.productFlavours, [
            Query.equal('productId', productId),
            Query.equal('isActive', true),
          ])
        : Promise.resolve([]),
    ])

    const links = linkRows.map(toProductFlavour)

    /*
     * The flavour library is fetched by id in one query rather than one per
     * link. An empty `links` list must not become `Query.equal('$id', [])`,
     * which Appwrite rejects.
     */
    const flavourRows =
      links.length > 0
        ? await listAllRows(tables.cakeFlavours, [
            Query.equal('$id', links.map((link) => link.flavourId)),
          ])
        : []

    const library = new Map<string, CakeFlavour>(
      flavourRows.map(toCakeFlavour).map((flavour) => [flavour.id, flavour]),
    )

    const flavours = links.flatMap((link) => {
      const flavour = library.get(link.flavourId)
      // A link whose flavour was deleted is skipped rather than rendered blank.
      return flavour ? [resolveFlavour(link, flavour)] : []
    })

    return toProduct(row, {
      images: imageRows.map(toProductImage),
      variants: variantRows.map(toProductVariant),
      flavours,
    })
  },
}

export type { ProductSummary }
