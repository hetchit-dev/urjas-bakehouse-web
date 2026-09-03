import { Query } from 'appwrite'

import { getTeams } from '@/lib/appwrite/client'
import { appwriteConfig } from '@/lib/appwrite/config'

/**
 * The one question this module answers: does the **server** consider the
 * signed-in user a member of the admins team?
 *
 * ## Why a team, and not a flag
 *
 * There is no `isAdmin` column anywhere, and there never should be. A value
 * stored on a row the client can read — or worse, one the client can write — is
 * not an authorisation boundary; it is a suggestion. Appwrite's tables and the
 * media bucket grant create/update/delete to `Role.team('admins')`, so
 * "administrator" is defined as *the thing Appwrite already enforces on every
 * single write*. This check reads that same fact rather than a parallel copy of
 * it, which is what stops the UI and the database from ever disagreeing.
 *
 * Appwrite also offers user **labels**, which are equally unforgeable (only an
 * API key can set them) and would cost one fewer request, since they arrive
 * with `account.get()`. They are deliberately not used: table permissions are
 * expressed in terms of teams, so a label would be a second source of truth
 * that could drift from the permissions doing the actual enforcing.
 *
 * ## This is a convenience, not the boundary
 *
 * Everything here runs in the browser and is therefore under the control of
 * whoever is using that browser. A determined visitor can make
 * `checkAdminAccess` return whatever they like — a breakpoint, a patched
 * bundle, a devtools call to the query cache. What they cannot do is make
 * Appwrite accept the write that follows, because the endpoint checks team
 * membership itself, on the server, on every request. The value of this check
 * is that an ordinary admin does not see a panel full of buttons that fail, and
 * an ordinary customer is not shown a door they cannot open.
 *
 * Read the guard in `RequireAdmin` as an ergonomic feature. Read the collection
 * permissions in docs/APPWRITE_SETUP.md §6 as the security control.
 */

export interface AdminAccess {
  /** True only when the server confirmed a **confirmed** membership. */
  isAdmin: boolean
  /**
   * The membership's team roles (`owner`, `manager`, …), informational only.
   * Empty when the user is not an admin. No UI branches on this yet; when one
   * does, it must still be backed by a server-side rule of its own.
   */
  roles: readonly string[]
}

const DENIED: AdminAccess = { isAdmin: false, roles: [] }

/**
 * Checks membership of the admins team for the signed-in user.
 *
 * ## Two calls, and why
 *
 * `teams.list()` returns the teams the caller belongs to and nothing else — a
 * customer gets an empty list rather than an error, so a negative answer is
 * cheap, definitive, and needs no special-casing.
 *
 * A positive answer is then narrowed by the membership row, because Appwrite
 * distinguishes *invited* from *joined*. An emailed invitation that has not
 * been accepted still produces a membership, but `Role.team('admins')` matches
 * only confirmed ones — so trusting the team list alone would show somebody an
 * Admin panel in which every save returned 403. A guard that disagrees with the
 * enforcement is worse than no guard, so `confirm` is checked.
 *
 * If that second call fails — a member's ability to list memberships depends on
 * their team role — the team-list answer stands. That is not a way in: the
 * membership refinement can only ever turn a positive into a negative, and the
 * case it catches is one the database rejects anyway.
 */
export async function checkAdminAccess(userId: string): Promise<AdminAccess> {
  if (userId.length === 0) return DENIED

  const teamId = appwriteConfig.adminTeamId
  const teams = getTeams()

  const memberOf = await teams.list()
  if (!memberOf.teams.some((team) => team.$id === teamId)) return DENIED

  try {
    const memberships = await teams.listMemberships({
      teamId,
      queries: [Query.equal('userId', userId), Query.limit(1)],
    })

    const membership = memberships.memberships[0]
    if (membership === undefined) return DENIED
    if (!membership.confirm) return DENIED

    return { isAdmin: true, roles: membership.roles }
  } catch {
    // The team list already came from the server and already said yes.
    return { isAdmin: true, roles: [] }
  }
}
