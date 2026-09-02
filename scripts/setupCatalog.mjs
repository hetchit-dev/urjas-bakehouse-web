#!/usr/bin/env node
/**
 * Provisions the six catalogue tables in Appwrite.
 *
 * Creates each table, its columns and its indexes from the declarative
 * description in `catalogSchema.mjs`. Idempotent: anything that already exists
 * is reported and skipped, so it is safe to re-run after adding a column.
 *
 * ## Security
 *
 * This is a SERVER-SIDE script. It uses an Appwrite API key, which is a
 * privileged credential that must never reach the browser bundle. The key is
 * read from `APPWRITE_API_KEY` — deliberately NOT prefixed `VITE_`, so Vite
 * cannot expose it even by accident. Run it from your machine or CI.
 *
 * ## Usage
 *
 *   node scripts/setupCatalog.mjs --dry-run     # print the schema, connect to nothing
 *   npm run appwrite:setup                      # provision, reading .env.local
 */

import { readFileSync } from 'node:fs'
import process from 'node:process'

import { Client, Databases, Permission, Role, TablesDB } from 'node-appwrite'

import { CATALOG_TABLES, DATABASE_ID } from './catalogSchema.mjs'

/* -------------------------------------------------------------------------- */
/*  Configuration                                                             */
/* -------------------------------------------------------------------------- */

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
const databaseId = process.env.APPWRITE_DATABASE_ID ?? DATABASE_ID
const dryRun = process.argv.includes('--dry-run')

/* -------------------------------------------------------------------------- */
/*  Dry run — prints the schema, connects to nothing                          */
/* -------------------------------------------------------------------------- */

if (dryRun) {
  console.log(`\nCatalogue schema for database "${databaseId}" (dry run, nothing created)\n`)

  for (const table of CATALOG_TABLES) {
    console.log(`${table.id}  (${table.name})  [${table.permissions}]`)

    for (const column of table.columns) {
      const parts = [column.type]
      if (column.size) parts.push(`size=${column.size}`)
      if (column.min !== undefined) parts.push(`min=${column.min}`)
      if (column.max !== undefined) parts.push(`max=${column.max}`)
      if (column.elements) parts.push(`[${column.elements.join('|')}]`)
      if (column.array) parts.push('array')
      if (column.required) parts.push('required')
      if (column.default !== undefined) parts.push(`default=${String(column.default)}`)
      console.log(`    ${column.key.padEnd(22)} ${parts.join(' ')}`)
    }

    for (const index of table.indexes) {
      console.log(
        `    idx ${index.key.padEnd(18)} ${index.type} (${index.attributes.join(', ')})`,
      )
    }
    console.log()
  }

  const columns = CATALOG_TABLES.reduce((n, t) => n + t.columns.length, 0)
  const indexes = CATALOG_TABLES.reduce((n, t) => n + t.indexes.length, 0)
  console.log(`${CATALOG_TABLES.length} tables, ${columns} columns, ${indexes} indexes.\n`)
  process.exit(0)
}

const missing = [
  ['APPWRITE_ENDPOINT', endpoint],
  ['APPWRITE_PROJECT_ID', projectId],
  ['APPWRITE_API_KEY', apiKey],
].filter(([, value]) => !value)

if (missing.length > 0) {
  console.error(
    [
      '',
      `Missing required environment variables: ${missing.map(([name]) => name).join(', ')}`,
      '',
      'This script needs a server API key. Create one at:',
      '  Appwrite console -> Settings -> API keys -> Create API key',
      'with the scopes listed in docs/APPWRITE_SETUP.md section 10.',
      '',
      'Then export them, or add them to .env.local. Note they are NOT prefixed',
      'VITE_ — an API key in a VITE_ variable would be compiled into the public',
      'bundle and readable by anyone who opens the site.',
      '',
      'Run with --dry-run to preview the schema without connecting.',
      '',
    ].join('\n'),
  )
  process.exit(1)
}

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                   */
/* -------------------------------------------------------------------------- */

const PERMISSION_SETS = {
  // Anyone may read the catalogue; only the admins team may change it.
  public_read_admin_write: () => [
    Permission.read(Role.any()),
    Permission.create(Role.team('admins')),
    Permission.update(Role.team('admins')),
    Permission.delete(Role.team('admins')),
  ],
}

let created = 0
let skipped = 0
let failed = 0

/** Treats "already exists" as success, so the script can be re-run safely. */
async function idempotent(label, fn) {
  try {
    await fn()
    console.log(`  + ${label}`)
    created += 1
  } catch (error) {
    if (error?.code === 409) {
      console.log(`  = ${label} (exists)`)
      skipped += 1
      return
    }
    console.error(`  ! ${label}: ${error?.message ?? String(error)}`)
    failed += 1
  }
}

/**
 * Appwrite builds columns asynchronously. Creating an index against a column
 * that is still processing fails, so wait for them to settle first.
 */
async function waitForColumns(tables, tableId, expected) {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const { columns } = await tables.listColumns({ databaseId, tableId })
    const ready = columns.filter((c) => c.status === 'available').map((c) => c.key)
    const broken = columns.filter((c) => c.status === 'failed')

    if (broken.length > 0) {
      throw new Error(`Columns failed to create: ${broken.map((c) => c.key).join(', ')}`)
    }
    if (expected.every((key) => ready.includes(key))) return

    await new Promise((resolve) => setTimeout(resolve, 1000))
  }
  throw new Error('Timed out waiting for columns to become available')
}

function createColumn(tables, tableId, column) {
  const base = { databaseId, tableId, key: column.key, required: column.required ?? false }
  const withArray = column.array ? { ...base, array: true } : base

  // Appwrite rejects a column that is both required and defaulted.
  const params =
    column.default !== undefined && !column.required && !column.array
      ? { ...withArray, default: column.default }
      : withArray

  switch (column.type) {
    case 'string':
      return tables.createStringColumn({ ...params, size: column.size })
    case 'integer':
      return tables.createIntegerColumn({ ...params, min: column.min, max: column.max })
    case 'boolean':
      return tables.createBooleanColumn(params)
    case 'enum':
      return tables.createEnumColumn({ ...params, elements: column.elements })
    case 'datetime':
      return tables.createDatetimeColumn(params)
    default:
      throw new Error(`Unknown column type: ${column.type}`)
  }
}

/* -------------------------------------------------------------------------- */
/*  Provision                                                                 */
/* -------------------------------------------------------------------------- */

const client = new Client().setEndpoint(endpoint).setProject(projectId).setKey(apiKey)
const tables = new TablesDB(client)
const databases = new Databases(client)

console.log(`\nProvisioning catalogue in "${projectId}" -> database "${databaseId}"`)

console.log('\nDatabase')
await idempotent(`database ${databaseId}`, () =>
  databases.create({ databaseId, name: "Urja's Bakehouse" }),
)

for (const table of CATALOG_TABLES) {
  console.log(`\nTable: ${table.id}`)

  await idempotent(`table ${table.id}`, () =>
    tables.createTable({
      databaseId,
      tableId: table.id,
      name: table.name,
      permissions: PERMISSION_SETS[table.permissions](),
      rowSecurity: false,
    }),
  )

  for (const column of table.columns) {
    await idempotent(`column ${column.key}`, () => createColumn(tables, table.id, column))
  }

  try {
    await waitForColumns(
      tables,
      table.id,
      table.columns.map((c) => c.key),
    )
  } catch (error) {
    console.error(`  ! waiting for ${table.id} columns: ${error.message}`)
    failed += 1
    continue
  }

  for (const index of table.indexes) {
    await idempotent(`index ${index.key}`, () =>
      tables.createIndex({
        databaseId,
        tableId: table.id,
        key: index.key,
        type: index.type,
        columns: index.attributes,
        orders: index.orders,
      }),
    )
  }
}

console.log(`\nDone. ${created} created, ${skipped} already existed, ${failed} failed.`)

if (failed > 0) {
  console.error('\nSome operations failed. Re-run to retry — the script is idempotent.\n')
  process.exit(1)
}

console.log('\nNext: seed categories and cake flavours, then verify in the console.\n')
