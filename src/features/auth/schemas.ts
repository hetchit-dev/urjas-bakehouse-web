import { z } from 'zod'

/**
 * Client-side form validation.
 *
 * This is a **convenience, not a control**. Appwrite validates everything again
 * server-side, and its rules are the ones that decide. Checking here only saves
 * a round trip and lets the message appear under the field that caused it,
 * rather than as one error at the top of the form.
 *
 * The password minimum matches Appwrite's own (8 characters). Setting a
 * stricter rule here than the server enforces would reject passwords the
 * account system would happily accept, which is confusing rather than safer —
 * password *policy* belongs in Auth → Security, where it applies to every route
 * in, including ones this form does not own.
 */

export const emailSchema = z
  .string()
  .trim()
  .min(1, 'Please enter your email address.')
  .email('That does not look like an email address.')

export const passwordSchema = z
  .string()
  .min(8, 'Passwords need to be at least 8 characters.')
  .max(256, 'That password is too long.')

export const nameSchema = z
  .string()
  .trim()
  .min(1, 'Please enter your name.')
  .max(128, 'That name is too long.')

export const loginSchema = z.object({
  email: emailSchema,
  // Only presence is checked when signing in. Telling someone their *existing*
  // password is too short would be both useless and a hint about the account.
  password: z.string().min(1, 'Please enter your password.'),
})

export const signupSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: passwordSchema,
})

export const forgotPasswordSchema = z.object({ email: emailSchema })

export const resetPasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Please confirm your new password.'),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: 'Those passwords do not match.',
    path: ['confirmPassword'],
  })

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
