/**
 * Category domain types. Mapped from the `categories` collection at the
 * repository boundary.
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
}
