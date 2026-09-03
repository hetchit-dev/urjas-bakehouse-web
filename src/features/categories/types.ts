/**
 * Category domain types. Mapped from the `categories` table at the repository
 * boundary by `toCategory` in `features/products/schemas.ts`.
 *
 * This is the single definition. `features/products/types.ts` re-exports it so
 * that the catalogue mappers, which live beside the product schemas, do not
 * need a second copy that could drift.
 */
export interface Category {
  id: string
  name: string
  slug: string
  /** Short line shown under the name on a category card. */
  description?: string
  /** Appwrite Storage file id. Undefined until real photography exists. */
  imageFileId?: string
  /** Describes the photograph for anyone who cannot see it. Always present. */
  imageAlt: string
  /** Display order chosen by the bakehouse. Ascending. */
  sortOrder: number
  /** Inactive categories are hidden from the storefront. */
  isActive: boolean
}
