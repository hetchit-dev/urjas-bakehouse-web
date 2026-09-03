import { AppwriteException, ID, Permission, Query, Role } from 'appwrite'

import { getAccount, getTables } from '@/lib/appwrite/client'
import { appwriteConfig } from '@/lib/appwrite/config'
import { env } from '@/lib/env'
import { splitName } from '../types'
import type { AuthUser, CustomerProfile } from '../types'

/**
 * Every call the application makes to Appwrite's Account API.
 *
 * Components never touch the SDK. They call these functions, which return
 * domain types and throw `AppwriteException` for the error layer to translate —
 * so swapping the backend, or the SDK's parameter style changing again, is a
 * change to this file alone.
 */

type AccountUser = Awaited<ReturnType<ReturnType<typeof getAccount>['get']>>

function toAuthUser(user: AccountUser): AuthUser {
  return {
    id: user.$id,
    name: user.name,
    email: user.email,
    emailVerified: user.emailVerification,
    createdAt: user.$createdAt,
  }
}

/**
 * The signed-in customer, or `null` when nobody is signed in.
 *
 * Appwrite answers "no session" with a 401, which is a normal state here and
 * not an error — the homepage is meant to work signed out. Translating it to
 * `null` means every caller does not have to special-case it, and a real
 * failure (network, server) still throws so it can be shown as an error.
 */
export async function getCurrentUser(): Promise<AuthUser | null> {
  try {
    return toAuthUser(await getAccount().get())
  } catch (error) {
    if (error instanceof AppwriteException && (error.code === 401 || error.code === 403)) {
      return null
    }
    throw error
  }
}

export interface SignupInput {
  name: string
  email: string
  password: string
}

/**
 * Creates an account, signs the new customer in, and creates their profile row.
 *
 * The order matters. Appwrite's `account.create` does **not** start a session,
 * so a signup that stopped there would leave someone with an account and a
 * login form. Signing in immediately is what makes signup feel like signup.
 *
 * The profile row is created last and its failure is swallowed deliberately:
 * the account exists and the session is live, so throwing here would report
 * failure for a signup that actually succeeded, and the customer would try
 * again and hit "email already exists". `ensureProfile` picks up the missing
 * row on the next session restore.
 */
export async function signup({ name, email, password }: SignupInput): Promise<AuthUser> {
  const account = getAccount()

  const created = await account.create({
    userId: ID.unique(),
    email,
    password,
    name: name.trim(),
  })

  await account.createEmailPasswordSession({ email, password })

  const user = toAuthUser(created)
  await ensureProfile(user)
  return user
}

export async function login(email: string, password: string): Promise<AuthUser> {
  await getAccount().createEmailPasswordSession({ email, password })
  return toAuthUser(await getAccount().get())
}

/**
 * Ends the session on this device only.
 *
 * `'current'` rather than `deleteSessions()`: signing out on a laptop should
 * not sign someone out of their phone.
 *
 * A failure is swallowed. If the session is already gone — expired, or revoked
 * elsewhere — the intent has been achieved, and showing an error for a
 * successful logout would leave the customer unsure whether they are signed
 * out.
 */
export async function logout(): Promise<void> {
  try {
    await getAccount().deleteSession({ sessionId: 'current' })
  } catch {
    // Already signed out. Nothing to report.
  }
}

/**
 * Sends a password-reset email.
 *
 * `url` must be a URL on a hostname registered as a Web platform in the
 * Appwrite console, or Appwrite rejects it — the check that stops this endpoint
 * being used to send people to an attacker's site. See
 * docs/APPWRITE_SETUP.md §8.4.
 */
export async function requestPasswordReset(email: string): Promise<void> {
  await getAccount().createRecovery({
    email,
    url: new URL('/reset-password', env.siteUrl).toString(),
  })
}

/** Completes the reset using the `userId` and `secret` from the email link. */
export async function completePasswordReset(
  userId: string,
  secret: string,
  password: string,
): Promise<void> {
  await getAccount().updateRecovery({ userId, secret, password })
}

/* -------------------------------------------------------------------------- */
/*  Profile                                                                   */
/* -------------------------------------------------------------------------- */

function toProfile(row: Record<string, unknown>): CustomerProfile {
  const lastName = typeof row['lastName'] === 'string' ? row['lastName'] : ''
  const phone = typeof row['phone'] === 'string' ? row['phone'] : ''

  return {
    id: String(row['$id']),
    userId: String(row['userId']),
    firstName: String(row['firstName']),
    ...(lastName.length > 0 ? { lastName } : {}),
    email: String(row['email']),
    ...(phone.length > 0 ? { phone } : {}),
    marketingOptIn: row['marketingOptIn'] === true,
  }
}

export async function getProfile(userId: string): Promise<CustomerProfile | null> {
  const result = await getTables().listRows({
    databaseId: appwriteConfig.databaseId,
    tableId: appwriteConfig.tables.customerProfiles,
    queries: [Query.equal('userId', userId), Query.limit(1)],
  })

  const row = result.rows[0]
  return row ? toProfile(row) : null
}

/**
 * Creates the customer's profile row if it is not there yet.
 *
 * Idempotent, and called on every session restore rather than only at signup,
 * so an account created before this table existed — or one whose profile
 * creation failed — heals on the customer's next visit instead of staying
 * broken until someone notices.
 *
 * The row is written with explicit **owner** permissions. `customer_profiles`
 * has row security on and grants create to any signed-in user, which without
 * these would produce a row its own owner could not read back. Admins can read
 * every profile through the table-level permission; no other customer can.
 */
export async function ensureProfile(user: AuthUser): Promise<CustomerProfile | null> {
  try {
    const existing = await getProfile(user.id)
    if (existing) return existing

    const { firstName, lastName } = splitName(user.name)

    const row = await getTables().createRow({
      databaseId: appwriteConfig.databaseId,
      tableId: appwriteConfig.tables.customerProfiles,
      rowId: ID.unique(),
      data: {
        userId: user.id,
        firstName: firstName.length > 0 ? firstName : user.email.split('@')[0],
        ...(lastName !== undefined ? { lastName } : {}),
        email: user.email,
        marketingOptIn: false,
      },
      permissions: [
        Permission.read(Role.user(user.id)),
        Permission.update(Role.user(user.id)),
        Permission.delete(Role.user(user.id)),
      ],
    })

    return toProfile(row)
  } catch {
    /*
     * A missing profile must never stop someone signing in. It is supplementary
     * data — the account is the source of truth for identity — and the next
     * session restore tries again.
     */
    return null
  }
}

export interface ProfileUpdate {
  /** The single name field, split across the profile's two columns. */
  name: string
  phone?: string
  marketingOptIn: boolean
}

/**
 * Saves the customer's profile.
 *
 * The name is written to **two places**, deliberately: `account.updateName`
 * because Appwrite's account is the source of truth for identity and is what
 * appears in the console and in emails it sends, and the profile row because
 * that is what an order slip and the admin screens read. Skipping either would
 * leave the two disagreeing about who the customer is.
 *
 * The email is not editable here. Changing it in Appwrite requires the current
 * password and resets verification, so it belongs in its own flow rather than
 * hidden inside a form that also saves a phone number.
 *
 * Unlike `ensureProfile`, failures here are **not** swallowed: the customer
 * pressed Save and is entitled to know whether it worked.
 */
export async function updateProfile(
  user: AuthUser,
  update: ProfileUpdate,
): Promise<CustomerProfile> {
  const trimmedName = update.name.trim()
  if (trimmedName !== user.name) {
    await getAccount().updateName({ name: trimmedName })
  }

  const existing = await getProfile(user.id)
  const { firstName, lastName } = splitName(trimmedName)
  const phone = update.phone?.trim() ?? ''

  const data = {
    firstName,
    // Sent as an empty string rather than omitted: leaving the key out would
    // keep the previous surname, so somebody correcting a name to a mononym
    // could never clear it.
    lastName: lastName ?? '',
    phone,
    marketingOptIn: update.marketingOptIn,
  }

  if (existing === null) {
    const created = await ensureProfile(user)
    if (created === null) {
      throw new Error('Could not create your profile. Please try again.')
    }
    const row = await getTables().updateRow({
      databaseId: appwriteConfig.databaseId,
      tableId: appwriteConfig.tables.customerProfiles,
      rowId: created.id,
      data,
    })
    return toProfile(row)
  }

  const row = await getTables().updateRow({
    databaseId: appwriteConfig.databaseId,
    tableId: appwriteConfig.tables.customerProfiles,
    rowId: existing.id,
    data,
  })

  return toProfile(row)
}
