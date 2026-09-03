import { Query } from 'appwrite'
import type { Models } from 'appwrite'

import { appwriteConfig } from './config'
import { getTables } from './client'

/** Appwrite's per-request ceiling. Asking for more is rejected. */
const MAX_PAGE_SIZE = 100

/**
 * Reads every row matching the queries, following the cursor to the end.
 *
 * `listRows` returns 25 rows by default and 100 at most, so any unpaginated
 * call silently truncates — which looks exactly like a catalogue with fewer
 * products in it. Cursor pagination is used rather than `offset` because an
 * offset walk re-scans from the start on every page and can skip or repeat rows
 * if something is written midway through.
 *
 * `safetyLimit` stops a runaway loop from hammering the plan's request quota if
 * a future filter ever fails to narrow. Reaching it is a bug, not a normal
 * outcome, so it throws rather than returning a quietly truncated list.
 */
export async function listAllRows(
  tableId: string,
  queries: readonly string[] = [],
  safetyLimit = 5_000,
): Promise<readonly unknown[]> {
  const tables = getTables()
  const rows: unknown[] = []
  let cursor: string | null = null

  for (;;) {
    const page: Models.RowList<Models.DefaultRow> = await tables.listRows({
      databaseId: appwriteConfig.databaseId,
      tableId,
      queries: [
        ...queries,
        Query.limit(MAX_PAGE_SIZE),
        ...(cursor === null ? [] : [Query.cursorAfter(cursor)]),
      ],
    })

    rows.push(...page.rows)

    if (page.rows.length < MAX_PAGE_SIZE) return rows

    const last: Models.DefaultRow | undefined = page.rows.at(-1)
    if (!last) return rows
    cursor = last.$id

    if (rows.length > safetyLimit) {
      throw new Error(
        `listAllRows("${tableId}") exceeded ${String(safetyLimit)} rows — the query is probably not filtering.`,
      )
    }
  }
}
