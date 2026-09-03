import { z } from 'zod'

import { SLUG_PATTERN } from '@/features/products/schemas'

/**
 * Validation for the admin category form.
 *
 * This is a **convenience, not a control**. Appwrite enforces the column types,
 * the sizes and the unique slug index itself, and those are the rules that
 * decide. Checking here saves a round trip and puts the message under the field
 * that caused it.
 *
 * Every limit below is taken from the live table rather than from what felt
 * reasonable, because a form that accepts 600 characters into a 500-character
 * column produces a failure the customer cannot act on:
 *
 * | Column        | Type            |
 * | ------------- | --------------- |
 * | `name`        | string(128)     |
 * | `slug`        | string(128), unique |
 * | `description` | string(500)     |
 * | `imageFileId` | string(64)      |
 * | `imageAlt`    | string(300)     |
 * | `sortOrder`   | integer 0–9999  |
 * | `isActive`    | boolean         |
 */

export const categoryFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Give the category a name.')
      .max(128, 'That name is too long — 128 characters at most.'),

    slug: z
      .string()
      .trim()
      .min(1, 'Give the category a web address.')
      .max(128, 'That address is too long — 128 characters at most.')
      .regex(
        SLUG_PATTERN,
        'Use lowercase words joined by single hyphens, like "gift-hampers".',
      ),

    description: z
      .string()
      .trim()
      .max(500, 'Keep the description under 500 characters.'),

    imageFileId: z.string().trim().max(64),

    imageAlt: z
      .string()
      .trim()
      .max(300, 'Keep the description under 300 characters.'),

    isActive: z.boolean(),
  })
  /*
   * An image with no description is the one combination that must not be
   * saveable. Alt text written later is alt text never written, and a category
   * tile is not decorative — it is the only thing distinguishing one link from
   * another on the shop page.
   */
  .refine((values) => values.imageFileId.length === 0 || values.imageAlt.length > 0, {
    message: 'Describe the picture so people using a screen reader know what it shows.',
    path: ['imageAlt'],
  })

export type CategoryFormValues = z.infer<typeof categoryFormSchema>

/**
 * Turns a name into a URL segment.
 *
 * Applied while typing the name, but only until the slug is edited by hand —
 * after that the two are independent, because changing a category's name should
 * not silently change its address and break every link to it.
 */
export function slugify(value: string): string {
  return value
    .normalize('NFKD')
    // Strip accents, so "Café" becomes "cafe" rather than "caf".
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 128)
    .replace(/-+$/g, '')
}

/**
 * The alt text used when the bakehouse has not written its own.
 *
 * Never an empty string and never "category image": a description that does not
 * describe is worse than none, because it silences the screen reader's own
 * fallback without saying anything.
 */
export function defaultImageAlt(name: string): string {
  const trimmed = name.trim()
  return trimmed.length > 0 ? `${trimmed} from Urja's Bakehouse` : "Urja's Bakehouse"
}
