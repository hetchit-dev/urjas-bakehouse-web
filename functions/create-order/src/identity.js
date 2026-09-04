/**
 * Who is asking.
 *
 * ## Why a JWT and not a header
 *
 * Appwrite populates `x-appwrite-user-id` on an execution it started for a
 * signed-in client, and it is tempting to read it. This function does not,
 * because the guarantee depends on how the execution was triggered, and the
 * consequence of being wrong is that any caller can name any user id and have
 * their order — with their name, phone number and history — filed under
 * somebody else's account.
 *
 * A JWT is a signed statement from Appwrite that the bearer holds a session.
 * Verifying it means asking Appwrite, with the token, who it belongs to, and
 * believing only the answer. The browser mints one immediately before checking
 * out (`account.createJWT()`, valid fifteen minutes) and sends it in a header.
 *
 * No token means a guest. That is a normal way to buy a cake here, not a
 * failure — it simply produces an order with no `userId`, which is reachable by
 * administrators and by a lookup that needs the order number and the email.
 *
 * ## Why an invalid token is refused rather than downgraded
 *
 * Treating a stale token as "guest" would quietly file a signed-in customer's
 * order outside their account, and they would find out by not finding it. A
 * 401 lets the browser mint a fresh token and try again, which it does once
 * before giving up.
 */

import { Account, Client } from 'node-appwrite'

import { CheckoutError, ERROR_CODES } from './http.js'

/** Custom, not `x-appwrite-*`: Appwrite owns that prefix on an execution's headers. */
export const JWT_HEADER = 'x-ub-session-jwt'

export async function resolveIdentity(config, headers) {
  const jwt = headers[JWT_HEADER] ?? headers[JWT_HEADER.toLowerCase()]

  if (typeof jwt !== 'string' || jwt.trim().length === 0) {
    return { userId: undefined }
  }

  const client = new Client()
    .setEndpoint(config.endpoint)
    .setProject(config.projectId)
    .setJWT(jwt.trim())

  try {
    const user = await new Account(client).get()
    return { userId: user.$id, accountEmail: user.email }
  } catch {
    throw new CheckoutError(
      ERROR_CODES.unauthorized,
      'Your session has expired. Please sign in again and retry — nothing was charged.',
    )
  }
}
