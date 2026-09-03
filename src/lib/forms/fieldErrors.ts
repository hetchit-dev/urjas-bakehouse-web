import type { z } from 'zod'

/**
 * Turning a zod failure into something a form can render.
 *
 * Shared rather than owned by one feature: the sign-up form and the admin
 * category form have the same problem, and two copies of it would eventually
 * disagree about whether to show one message per field or all of them.
 */

/**
 * Flattens a zod failure into `{ field: message }` for the form.
 *
 * Only the first message per field is kept: stacking three complaints under one
 * input is noise, and the customer fixes them one at a time anyway.
 */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {}

  for (const issue of error.issues) {
    const field = issue.path[0]
    if (typeof field === 'string' && errors[field] === undefined) {
      errors[field] = issue.message
    }
  }

  return errors
}

/**
 * Spreads a field's error onto an input, or nothing when there is none.
 *
 * `exactOptionalPropertyTypes` makes `error={errors.email}` a type error,
 * because `error?: string` and `error: string | undefined` are not the same
 * thing — and the distinction is real: passing an explicit `undefined` would
 * put the field into an error state with no message on a component that
 * accepted it. Spreading an empty object is the honest way to say "no error".
 */
export function errorProp(
  errors: Record<string, string>,
  field: string,
): { error?: string } {
  const message = errors[field]
  return message === undefined ? {} : { error: message }
}
