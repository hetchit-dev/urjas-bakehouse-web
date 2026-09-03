/**
 * Authentication domain types.
 *
 * These describe the signed-in customer as the **application** sees them, not
 * as Appwrite returns them. `Models.User` carries a good deal the UI has no
 * business knowing — MFA factors, hashed-password metadata, session targets —
 * and mapping at the repository boundary keeps that out of components.
 */

export interface AuthUser {
  id: string
  name: string
  email: string
  /** Whether the email address has been confirmed. */
  emailVerified: boolean
  createdAt: string
}

/**
 * The customer's profile row.
 *
 * Separate from the account because Appwrite's account holds only name, email
 * and preferences. Everything the bakehouse needs for an order — a phone number
 * to call when a cake is ready, marketing consent — lives here, in a table we
 * control and can query.
 */
export interface CustomerProfile {
  id: string
  userId: string
  firstName: string
  lastName?: string
  email: string
  phone?: string
  marketingOptIn: boolean
}

/**
 * Splits a single "Name" field into the profile's two columns.
 *
 * The signup form asks for one name, because that is what a person has. The
 * profile stores two because an order slip reads better as "Aanya S." than as a
 * full name.
 *
 * A name with no space is stored entirely as `firstName` and no last name at
 * all. Mononyms are real, and requiring people to invent a surname to buy a
 * brownie is the kind of form that turns customers away. `lastName` is
 * therefore optional in the schema.
 */
export function splitName(fullName: string): { firstName: string; lastName?: string } {
  const trimmed = fullName.trim().replace(/\s+/g, ' ')
  const lastSpace = trimmed.lastIndexOf(' ')

  if (lastSpace === -1) return { firstName: trimmed }

  return {
    firstName: trimmed.slice(0, lastSpace),
    lastName: trimmed.slice(lastSpace + 1),
  }
}
