import { z } from 'zod'

/**
 * Column helpers for parsing Appwrite rows.
 *
 * ## The problem these exist to solve
 *
 * Appwrite returns **`null`** for any optional column that has never been
 * written — which is every optional column on a row created by hand in the
 * console, and every column a form does not own. The live tables were also
 * provisioned without column-level defaults, so `null` arrives even where the
 * schema intended `0`, `false` or `""`.
 *
 * Zod's own `.optional()` and `.default()` only handle `undefined`. Used
 * directly against Appwrite they produce a parser that throws on perfectly
 * ordinary rows — and because parsing happens at the repository boundary, one
 * unset checkbox takes down a whole page rather than one field.
 *
 * This was found twice: first on `categories`, where an unwritten `sortOrder`
 * came back `null`; then on `products`, where a product with no compare-at
 * price could not be read back at all. Both times the fix was the same, so it
 * lives in one place now rather than being rediscovered per feature.
 *
 * Writers should still send every column explicitly — a row that holds no nulls
 * is better than a parser that tolerates them. These are the second line of
 * defence, for rows this application did not write.
 */

/**
 * A text column that may be absent.
 *
 * `null` (never written) and `""` (written empty) both mean "no value", so both
 * become `undefined` and callers have one case to handle instead of three.
 */
export const optionalText = (max: number) =>
  z
    .string()
    .max(max)
    .nullish()
    .transform((value) =>
      value === undefined || value === null || value.length === 0 ? undefined : value,
    )

/** Any optional column that is not text — a number, an enum, a boolean. */
export const optionalColumn = <T extends z.ZodType>(schema: T) =>
  schema.nullish().transform((value): z.infer<T> | undefined => value ?? undefined)

/**
 * A column with a fallback, tolerant of `null`.
 *
 * Use instead of `.default()` on anything read back from Appwrite.
 */
export const withDefault = <T extends z.ZodType>(schema: T, fallback: z.infer<T>) =>
  schema
    .nullish()
    .transform((value): z.infer<T> =>
      value === undefined || value === null ? fallback : (value as z.infer<T>),
    )
