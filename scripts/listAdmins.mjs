#!/usr/bin/env node
/**
 * Lists who holds administrator access to Urja's Bakehouse.
 *
 * Admin rights are membership of the Appwrite `admins` team — there is no flag
 * on a user row to inspect — so this reads the team and its memberships and
 * prints them, including whether each membership has been **confirmed**. An
 * invitation that was emailed but never accepted shows as unconfirmed, and an
 * unconfirmed membership grants nothing: `Role.team('admins')` in the table
 * permissions matches confirmed members only. That is the difference between
 * "I was invited" and "I am an admin", and it is the commonest reason a new
 * admin finds every save rejected.
 *
 * ## Read-only, on purpose
 *
 * This script creates nothing and changes nothing. Granting admin access is a
 * deliberate act that belongs in the Appwrite console, where it is logged and
 * where the person doing it can see exactly who they are adding — not in a
 * command whose arguments are easy to mistype. See docs/APPWRITE_SETUP.md §9
 * for those steps.
 *
 * ## Security
 *
 * SERVER-SIDE only. It uses `APPWRITE_API_KEY`, a privileged credential that
 * must never be prefixed `VITE_` and must never reach the browser bundle.
 * Requires the `teams.read` scope and nothing more.
 *
 * ## Usage
 *
 *   npm run appwrite:admins
 */

import { readFileSync } from 'node:fs'
import process from 'node:process'

import { Client, Teams } from 'node-appwrite'

/** Minimal .env.local reader — avoids a dependency for a few lines of parsing. */
function loadEnvFile(path = '.env.local') {
  try {
    for (const line of readFileSync(path, 'utf8').split('\n')) {
      const match = /^\s*([A-Z0-9_]+)\s*=\s*(.*)$/.exec(line)
      if (!match) continue
      const [, key, rawValue] = match
      if (process.env[key] === undefined) {
        process.env[key] = rawValue.trim().replace(/^["']|["']$/g, '')
      }
    }
  } catch {
    // No .env.local is fine — the variables may come from the environment.
  }
}

loadEnvFile()

const endpoint = process.env.APPWRITE_ENDPOINT ?? process.env.VITE_APPWRITE_ENDPOINT
const projectId = process.env.APPWRITE_PROJECT_ID ?? process.env.VITE_APPWRITE_PROJECT_ID
const apiKey = process.env.APPWRITE_API_KEY
const teamId = process.env.APPWRITE_TEAM_ADMINS ?? process.env.VITE_APPWRITE_TEAM_ADMINS ?? 'admins'

if (!endpoint || !projectId || !apiKey) {
  console.error(
    [
      'Missing configuration. This script needs:',
      '  APPWRITE_ENDPOINT    (or VITE_APPWRITE_ENDPOINT)',
      '  APPWRITE_PROJECT_ID  (or VITE_APPWRITE_PROJECT_ID)',
      '  APPWRITE_API_KEY     — server-side only, never a VITE_ variable',
      '',
      'See docs/APPWRITE_SETUP.md §10.',
    ].join('\n'),
  )
  process.exit(1)
}

const teams = new Teams(new Client().setEndpoint(endpoint).setProject(projectId).setKey(apiKey))

let team
try {
  team = await teams.get({ teamId })
} catch (error) {
  if (error.code === 404) {
    console.error(
      [
        `No team with the ID "${teamId}" exists in this project.`,
        '',
        'Nobody has admin access, and nobody can be given it until the team is',
        'created. docs/APPWRITE_SETUP.md §9 has the exact steps.',
      ].join('\n'),
    )
    process.exit(1)
  }
  if (error.code === 401) {
    console.error(`The API key cannot read teams. Add the "teams.read" scope — ${error.message}`)
    process.exit(1)
  }
  throw error
}

const { memberships } = await teams.listMemberships({ teamId })

console.log(`\nTeam: ${team.name}  (ID: ${team.$id})`)
console.log(`Members: ${String(memberships.length)}\n`)

if (memberships.length === 0) {
  console.log('  No members. The team exists but grants access to nobody.\n')
} else {
  for (const m of memberships) {
    const state = m.confirm ? 'confirmed' : 'INVITED — not accepted, grants nothing'
    console.log(`  ${m.userEmail || '(no email)'}`)
    console.log(`    name    ${m.userName || '(unnamed)'}`)
    console.log(`    user id ${m.userId}`)
    console.log(`    roles   ${m.roles.join(', ') || '(none)'}`)
    console.log(`    status  ${state}`)
    console.log('')
  }
}

const unconfirmed = memberships.filter((m) => !m.confirm)
if (unconfirmed.length > 0) {
  console.log(
    `${String(unconfirmed.length)} membership(s) are still invitations. They have no admin\n` +
      'access until the invitee opens the email and accepts.\n',
  )
}

const confirmed = memberships.length - unconfirmed.length
if (confirmed === 0) {
  console.log('WARNING: nobody currently holds admin access to this project.\n')
}
