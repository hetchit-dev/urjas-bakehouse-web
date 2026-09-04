import { z } from 'zod'

import { SLUG_PATTERN } from '@/features/products/schemas'

/**
 * Validation for the cake-flavour form.
 *
 * Limits read from the live `cake_flavours` table: `name` string(64), `slug`
 * string(64) unique, `description` string(300). Smaller than the category
 * columns, and the form has to say so rather than letting a 100-character
 * flavour name fail at the database.
 */
export const flavourFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Give the flavour a name.')
    .max(64, 'That name is too long — 64 characters at most.'),

  slug: z
    .string()
    .trim()
    .min(1, 'Give the flavour a short code.')
    .max(64, 'That code is too long — 64 characters at most.')
    .regex(SLUG_PATTERN, 'Use lowercase words joined by single hyphens, like "belgian-chocolate".'),

  description: z
    .string()
    .trim()
    .max(300, 'Keep the description under 300 characters.'),

  isActive: z.boolean(),
})

export type FlavourFormValues = z.infer<typeof flavourFormSchema>
