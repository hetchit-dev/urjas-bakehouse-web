#!/usr/bin/env node
/**
 * Provisions every Appwrite table for Urja's Bakehouse.
 *
 * Creates each table, its columns and its indexes from the declarative schema
 * in `appwriteSchema.mjs`. Idempotent: anything that already exists is reported
 * and skipped, so it is safe to re-run after adding a column.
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
 *   npm run appwrite:setup:dry          # print the schema, connect to nothing
 *   npm run appwrite:setup              # provision everything
 *   npm run appwrite:setup -- --only=products,orders
 *   npm run appwrite:setup -- --replace-bucket   # see ensureBucket()
 */

import { readFileSync } from 'node:fs'
import process from 'node:process'

import { Client, Databases, Permission, Query, Role, Storage, TablesDB } from 'node-appwrite'

import {
  ALL_TABLES,
  DATABASE_ID,
  DATABASE_NAME,
  LEGACY_BUCKET_IDS,
  MEDIA_BUCKET,
} from './appwriteSchema.mjs'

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
const adminTeamId = process.env.APPWRITE_TEAM_ADMINS ?? 'admins'

/*
 * The bucket to provision. Overridable for the same reason the database id is:
 * the free plan allows one bucket, and a project may already have one under a
 * different name. Pointing this at that bucket reconciles its settings and
 * permissions instead of trying to create a second one.
 */
const bucketId =
  process.env.APPWRITE_BUCKET_ID ?? process.env.VITE_APPWRITE_BUCKET_MEDIA ?? MEDIA_BUCKET.id

const dryRun = process.argv.includes('--dry-run')
const onlyArg = process.argv.find((arg) => arg.startsWith('--only='))
const onlyIds = onlyArg ? onlyArg.slice('--only='.length).split(',').map((s) => s.trim()) : null
const replaceBucket = process.argv.includes('--replace-bucket')

const tables = onlyIds ? ALL_TABLES.filter((t) => onlyIds.includes(t.id)) : ALL_TABLES

// `storage` is a valid selector that names the bucket rather than a table, so
// `--only=storage` is a request for exactly zero tables, not a typo.
const includeStorage = !onlyIds || onlyIds.includes('storage')

if (onlyIds && tables.length === 0 && !includeStorage) {
  console.error(`\nNo tables matched --only=${onlyIds.join(',')}\n`)
  console.error(`Known tables: ${ALL_TABLES.map((t) => t.id).join(', ')}`)
  console.error('Plus the selector `storage` for the media bucket.\n')
  process.exit(1)
}

/* -------------------------------------------------------------------------- */
/*  Dry run — prints the schema, connects to nothing                          */
/* -------------------------------------------------------------------------- */

function describeColumn(column) {
  const parts = [column.type]
  if (column.size) parts.push(`size=${column.size}`)
  if (column.min !== undefined) parts.push(`min=${column.min}`)
  if (column.max !== undefined) parts.push(`max=${column.max}`)
  if (column.elements) parts.push(`[${column.elements.join('|')}]`)
  if (column.array) parts.push('array')
  if (column.required) parts.push('required')
  if (column.default !== undefined) parts.push(`default=${String(column.default)}`)
  return parts.join(' ')
}

if (dryRun) {
  console.log(`\nAppwrite schema for database "${databaseId}" (dry run, nothing created)\n`)

  let group = null
  for (const table of tables) {
    if (table.group !== group) {
      group = table.group
      console.log(`--- ${group} ---\n`)
    }

    const security = table.rowSecurity ? ', rowSecurity' : ''
    console.log(`${table.id}  (${table.name})  [${table.permissions}${security}]`)

    for (const column of table.columns) {
      console.log(`    ${column.key.padEnd(22)} ${describeColumn(column)}`)
    }
    for (const index of table.indexes) {
      console.log(`    idx ${index.key.padEnd(18)} ${index.type} (${index.attributes.join(', ')})`)
    }
    console.log()
  }

  const columns = tables.reduce((n, t) => n + t.columns.length, 0)
  const indexes = tables.reduce((n, t) => n + t.indexes.length, 0)
  console.log(`${tables.length} tables, ${columns} columns, ${indexes} indexes.\n`)

  console.log('--- storage ---\n')
  console.log(`${MEDIA_BUCKET.id}  (${MEDIA_BUCKET.name})  [public_read_admin_write]`)
  console.log(`    max file size  ${(MEDIA_BUCKET.maximumFileSize / 1_000_000).toFixed(0)} MB`)
  console.log(`    extensions     ${MEDIA_BUCKET.allowedFileExtensions.join(', ')}`)
  console.log(`    one bucket for product, content and brand files — see appwriteSchema.mjs\n`)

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
/*  Permissions                                                               */
/* -------------------------------------------------------------------------- */

const admins = () => Role.team(adminTeamId)

const PERMISSION_BUILDERS = {
  // The catalogue and CMS: anyone reads, admins write.
  public_read_admin_write: () => [
    Permission.read(Role.any()),
    Permission.create(admins()),
    Permission.update(admins()),
    Permission.delete(admins()),
  ],

  /*
   * Orders. Note the absence of any create permission: no browser session may
   * create an order. Only the create-order Function, which uses a server API
   * key and bypasses table permissions, may write one — which is what makes
   * price tampering and stock oversell impossible from the client.
   */
  admin_only_no_create: () => [
    Permission.read(admins()),
    Permission.update(admins()),
    Permission.delete(admins()),
  ],

  // Customer data. Row security carries per-row owner permissions, written at
  // creation time as Permission.read(Role.user(uid)) and friends.
  owner_managed: () => [
    Permission.read(admins()),
    Permission.create(Role.users()),
    Permission.update(admins()),
    Permission.delete(admins()),
  ],

  // The contact form: anyone may submit, only admins may read.
  public_create_admin_read: () => [
    Permission.read(admins()),
    Permission.create(Role.any()),
    Permission.update(admins()),
    Permission.delete(admins()),
  ],

  // No permissions at all — API key access only.
  server_only: () => [],
}

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                   */
/* -------------------------------------------------------------------------- */

let created = 0
let skipped = 0
let failed = 0
const failures = []
const drift = []
const notices = []

function recordFailure(scope, label, error) {
  const message = error?.message ?? String(error)
  console.error(`  ! ${label}: ${message}`)
  failures.push({ scope, label, message })
  failed += 1
}

/** Treats "already exists" as success, so the script can be re-run safely. */
async function idempotent(scope, label, fn) {
  try {
    await fn()
    console.log(`  + ${label}`)
    created += 1
    return true
  } catch (error) {
    if (error?.code === 409) {
      console.log(`  = ${label} (exists)`)
      skipped += 1
      return true
    }
    recordFailure(scope, label, error)
    return false
  }
}

/**
 * Waits for columns to finish building.
 *
 * Appwrite creates columns asynchronously, and an index created against a
 * column that is still processing fails. Only columns that actually exist are
 * waited for: a column that failed to create will never appear, and waiting for
 * it would burn the whole timeout and then report a misleading
 * "timed out" instead of the real cause.
 */
/**
 * Lists every column on a table.
 *
 * `listColumns` returns a page of 25 by default. Tables here go well past that
 * — `products` has 27 columns and `orders` 28 — so an unpaginated call silently
 * omits the tail, which then looks exactly like a column that was never
 * created. Paginating is what makes the readiness check trustworthy.
 */
async function listAllColumns(tablesApi, tableId) {
  const all = []
  const limit = 100

  for (let offset = 0; ; offset += limit) {
    const page = await tablesApi.listColumns({
      databaseId,
      tableId,
      queries: [Query.limit(limit), Query.offset(offset)],
    })

    all.push(...page.columns)
    if (page.columns.length === 0 || all.length >= page.total) break
  }

  return all
}

/**
 * Reports columns whose live type no longer matches the schema.
 *
 * Appwrite cannot change a column's type in place, and this script skips
 * anything that already exists — so a column created before the schema changed
 * keeps its original type silently. The common case is a prose field created as
 * VARCHAR before it was moved to TEXT: it still works, but it keeps consuming
 * the table's 65,535-byte row budget and can block later columns from being
 * created at all.
 *
 * Reported as a warning, never a failure: the fix is destructive (delete and
 * recreate the column, losing its data) and is the operator's call.
 */
async function reportTypeDrift(tablesApi, table) {
  try {
    const columns = await listAllColumns(tablesApi, table.id)
    const live = new Map(columns.map((column) => [column.key, column]))

    for (const column of table.columns) {
      const actual = live.get(column.key)
      if (!actual) continue

      // Only flag the case we can identify confidently: schema wants TEXT, the
      // live column is a sized string.
      const isSizedString =
        typeof actual.size === 'number' && actual.size > 0 && actual.size < 20000

      if (column.type === 'text' && isSizedString) {
        drift.push({
          table: table.id,
          column: column.key,
          message: `is varchar(${actual.size}) but the schema now specifies text`,
        })
      }
    }
  } catch {
    // Drift reporting is advisory. Never let it fail a run.
  }
}

async function waitForColumns(tablesApi, tableId, expectedKeys) {
  const deadline = Date.now() + 120_000
  let lastAbsent = []

  while (Date.now() < deadline) {
    const columns = await listAllColumns(tablesApi, tableId)
    const byKey = new Map(columns.map((column) => [column.key, column]))

    const present = expectedKeys.filter((key) => byKey.has(key))
    const absent = expectedKeys.filter((key) => !byKey.has(key))
    const broken = present.filter((key) => byKey.get(key).status === 'failed')
    const pending = present.filter((key) => byKey.get(key).status !== 'available')

    if (broken.length > 0) {
      return { ok: false, reason: `columns failed to build: ${broken.join(', ')}` }
    }

    // A column that was just created may not appear in the listing straight
    // away, so absence is retried rather than treated as terminal.
    if (pending.length === 0 && absent.length === 0) return { ok: true }

    lastAbsent = absent
    await new Promise((resolve) => setTimeout(resolve, 1000))
  }

  return {
    ok: false,
    reason:
      lastAbsent.length > 0
        ? `columns never appeared: ${lastAbsent.join(', ')}`
        : 'timed out waiting for columns to become available',
  }
}

function createColumn(tablesApi, tableId, column) {
  const base = { databaseId, tableId, key: column.key, required: column.required ?? false }
  const withArray = column.array ? { ...base, array: true } : base

  /*
   * The SDK parameter is `xdefault`, not `default`. Passing `default` is
   * silently ignored, which produced columns with no default at all — a bug
   * that is invisible until a row is written without the field.
   *
   * Appwrite also rejects a column that is both required and defaulted, and
   * array columns cannot have one.
   */
  const params =
    column.default !== undefined && !column.required && !column.array
      ? { ...withArray, xdefault: column.default }
      : withArray

  switch (column.type) {
    case 'varchar':
      return tablesApi.createVarcharColumn({ ...params, size: column.size })
    // TEXT, stored outside the row. Used for prose so long fields do not
    // consume the 65,535-byte row budget. See appwriteSchema.mjs.
    case 'text':
      return tablesApi.createTextColumn(params)
    case 'integer':
      return tablesApi.createIntegerColumn({ ...params, min: column.min, max: column.max })
    case 'boolean':
      return tablesApi.createBooleanColumn(params)
    case 'enum':
      return tablesApi.createEnumColumn({ ...params, elements: column.elements })
    case 'datetime':
      return tablesApi.createDatetimeColumn(params)
    case 'email':
      return tablesApi.createEmailColumn(params)
    case 'url':
      return tablesApi.createUrlColumn(params)
    default:
      throw new Error(`Unknown column type: ${column.type}`)
  }
}

/**
 * Ensures the database exists.
 *
 * Checks first rather than creating blindly: on a plan that is already at its
 * database limit, `create` fails with a quota error even when the database is
 * present, which reads as a failure when nothing is actually wrong.
 */
async function ensureDatabase(databasesApi) {
  try {
    const existing = await databasesApi.get({ databaseId })
    console.log(`  = database ${databaseId} ("${existing.name}") (exists)`)
    skipped += 1
    return true
  } catch (error) {
    if (error?.code !== 404) {
      recordFailure('database', `checking database ${databaseId}`, error)
      return false
    }
  }

  try {
    await databasesApi.create({ databaseId, name: DATABASE_NAME })
    console.log(`  + database ${databaseId}`)
    created += 1
    return true
  } catch (error) {
    const message = error?.message ?? String(error)

    if (/maximum number of databases/i.test(message)) {
      console.error(
        [
          `  ! database ${databaseId} does not exist, and this project's plan is at its`,
          '    database limit. Either:',
          '      - delete an unused database in the Appwrite console, or',
          `      - point this script at an existing one:  APPWRITE_DATABASE_ID=<id>`,
          '',
        ].join('\n'),
      )
      failures.push({ scope: 'database', label: databaseId, message })
      failed += 1
      return false
    }

    recordFailure('database', `database ${databaseId}`, error)
    return false
  }
}

/* -------------------------------------------------------------------------- */
/*  Storage                                                                   */
/* -------------------------------------------------------------------------- */

/** The full desired state of the media bucket, used for both create and update. */
function bucketSettings() {
  return {
    bucketId,
    name: MEDIA_BUCKET.name,
    permissions: PERMISSION_BUILDERS.public_read_admin_write(),
    fileSecurity: MEDIA_BUCKET.fileSecurity,
    enabled: true,
    maximumFileSize: MEDIA_BUCKET.maximumFileSize,
    allowedFileExtensions: MEDIA_BUCKET.allowedFileExtensions,
    compression: MEDIA_BUCKET.compression,
    encryption: MEDIA_BUCKET.encryption,
    antivirus: MEDIA_BUCKET.antivirus,
  }
}

/** Every bucket in the project that is not the canonical one, with its file count. */
async function findOtherBuckets(storageApi) {
  const { buckets } = await storageApi.listBuckets()
  const others = []

  for (const bucket of buckets) {
    if (bucket.$id === bucketId) continue
    let fileCount = null
    try {
      const files = await storageApi.listFiles({ bucketId: bucket.$id, queries: [Query.limit(1)] })
      fileCount = files.total
    } catch {
      // Unreadable bucket — treat the count as unknown, which blocks deletion.
    }
    others.push({ id: bucket.$id, name: bucket.name, fileCount })
  }

  return others
}

/**
 * Ensures the single media bucket exists and matches the schema.
 *
 * Unlike tables, an existing bucket is *updated* rather than skipped. A bucket
 * created by hand in the console starts with an empty permission list, which
 * means nobody — not even an anonymous visitor loading a product photo — can
 * read a file from it. Reconciling on every run is what makes that failure
 * impossible to leave in place.
 *
 * The free plan allows one bucket per project, so if a differently-named bucket
 * already occupies that slot the script cannot simply create another. It
 * reports the situation and offers two ways out: keep the existing bucket by
 * setting VITE_APPWRITE_BUCKET_MEDIA to its id, or re-run with
 * `--replace-bucket` to delete it and create the canonical one. Deletion only
 * ever happens on an empty bucket, and only when that flag is passed.
 */
async function ensureBucket(storageApi) {
  try {
    await storageApi.getBucket({ bucketId })
    await storageApi.updateBucket(bucketSettings())
    console.log(`  = bucket ${bucketId} (exists, settings and permissions reconciled)`)
    skipped += 1
    return true
  } catch (error) {
    if (error?.code !== 404) {
      recordFailure('storage', `checking bucket ${bucketId}`, error)
      return false
    }
  }

  let others = []
  try {
    others = await findOtherBuckets(storageApi)
  } catch (error) {
    recordFailure('storage', 'listing buckets', error)
    return false
  }

  if (others.length > 0 && replaceBucket) {
    const occupied = others.filter((bucket) => bucket.fileCount !== 0)

    if (occupied.length > 0) {
      const describe = (bucket) =>
        `${bucket.id} (${bucket.fileCount === null ? 'file count unknown' : `${bucket.fileCount} files`})`
      recordFailure(
        'storage',
        'replacing bucket',
        new Error(
          `refusing to delete a bucket that is not empty: ${occupied.map(describe).join(', ')}. ` +
            'Move or delete its files in the console first.',
        ),
      )
      return false
    }

    for (const bucket of others) {
      const legacy = LEGACY_BUCKET_IDS.includes(bucket.id) ? ' (from the old three-bucket plan)' : ''
      await idempotent('storage', `deleted empty bucket ${bucket.id}${legacy}`, () =>
        storageApi.deleteBucket({ bucketId: bucket.id }),
      )
    }
  }

  try {
    await storageApi.createBucket(bucketSettings())
    console.log(`  + bucket ${bucketId}`)
    created += 1
    return true
  } catch (error) {
    const message = error?.message ?? String(error)

    if (/maximum number of buckets/i.test(message) && others.length > 0) {
      const list = others
        .map((b) => `        ${b.id}${b.fileCount === null ? '' : ` — ${b.fileCount} files`}`)
        .join('\n')
      console.warn(
        [
          `  ~ bucket ${bucketId} not created: this project's plan is at its bucket`,
          '    limit and another bucket already occupies the slot:',
          list,
          '',
          '    Either keep that bucket — add to .env.local and re-run, which also',
          '    reconciles its permissions:',
          `        VITE_APPWRITE_BUCKET_MEDIA=${others[0].id}`,
          '    or replace it (deletes it, only if empty):',
          '        npm run appwrite:setup -- --replace-bucket',
          '',
        ].join('\n'),
      )
      notices.push(
        `storage: bucket "${others[0].id}" occupies the only slot. Its permissions are NOT ` +
          'reconciled until you point VITE_APPWRITE_BUCKET_MEDIA at it or replace it.',
      )
      return false
    }

    recordFailure('storage', `bucket ${MEDIA_BUCKET.id}`, error)
    return false
  }
}

/* -------------------------------------------------------------------------- */
/*  Provision                                                                 */
/* -------------------------------------------------------------------------- */

const client = new Client().setEndpoint(endpoint).setProject(projectId).setKey(apiKey)
const tablesApi = new TablesDB(client)
const databasesApi = new Databases(client)
const storageApi = new Storage(client)

console.log(`\nProvisioning "${projectId}" -> database "${databaseId}"`)
console.log(`${tables.length} tables, bucket "${bucketId}", admin team "${adminTeamId}"\n`)

console.log('Database')
const databaseReady = await ensureDatabase(databasesApi)

if (!databaseReady) {
  console.error('\nCannot continue without a database.\n')
  process.exit(1)
}

// Storage is independent of the tables, so `--only=<table>` skips it unless
// `storage` is named explicitly.
if (includeStorage) {
  console.log('\nStorage')
  await ensureBucket(storageApi)
}

for (const table of tables) {
  console.log(`\nTable: ${table.id}`)

  const permissions = PERMISSION_BUILDERS[table.permissions]
  if (!permissions) {
    recordFailure('table', `table ${table.id}`, new Error(`Unknown permission preset: ${table.permissions}`))
    continue
  }

  const tableReady = await idempotent('table', `table ${table.id}`, () =>
    tablesApi.createTable({
      databaseId,
      tableId: table.id,
      name: table.name,
      permissions: permissions(),
      rowSecurity: table.rowSecurity ?? false,
    }),
  )

  if (!tableReady) {
    console.log('  - skipping columns and indexes (table unavailable)')
    continue
  }

  const columnResults = []
  for (const column of table.columns) {
    const ok = await idempotent('column', `column ${column.key}`, () =>
      createColumn(tablesApi, table.id, column),
    )
    if (ok) columnResults.push(column.key)
  }

  await reportTypeDrift(tablesApi, table)

  const settled = await waitForColumns(tablesApi, table.id, columnResults)
  if (!settled.ok) {
    recordFailure('columns', `${table.id} columns`, new Error(settled.reason))
    console.log('  - skipping indexes (columns not ready)')
    continue
  }

  // An index over a column that failed to create can never succeed, so skip it
  // with a clear reason rather than letting Appwrite return a vague error.
  for (const index of table.indexes) {
    const unavailable = index.attributes.filter((key) => !columnResults.includes(key))
    if (unavailable.length > 0) {
      console.log(`  - index ${index.key} skipped (missing column: ${unavailable.join(', ')})`)
      continue
    }

    await idempotent('index', `index ${index.key}`, () =>
      tablesApi.createIndex({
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

if (drift.length > 0) {
  console.warn('\nColumn type drift (advisory — nothing was changed):')
  for (const item of drift) {
    console.warn(`  ~ ${item.table}.${item.column} ${item.message}`)
  }
  console.warn(
    [
      '',
      '  These columns were created before the schema changed and keep their old',
      '  type. They still work. Converting means deleting and recreating the',
      '  column, which discards its data — safe on an empty catalogue, not on a',
      '  populated one. Worth doing before launch: a varchar prose column eats',
      '  the row-size budget and can stop later columns from being created.',
    ].join('\n'),
  )
}

if (notices.length > 0) {
  console.warn('\nNeeds a decision:')
  for (const notice of notices) console.warn(`  ~ ${notice}`)
}

console.log(`\nDone. ${created} created, ${skipped} already existed, ${failed} failed.`)

if (failures.length > 0) {
  console.error('\nFailures:')
  for (const failure of failures) {
    console.error(`  [${failure.scope}] ${failure.label}`)
    console.error(`      ${failure.message}`)
  }
  console.error('\nRe-run to retry — the script is idempotent.\n')
  process.exit(1)
}

console.log('\nNext:')
console.log('  - create the `admins` team (docs/APPWRITE_SETUP.md section 9)')
console.log('  - seed categories, cake flavours and site_settings/default')
console.log('  - seed counters/order_number_<year> with value 0\n')
