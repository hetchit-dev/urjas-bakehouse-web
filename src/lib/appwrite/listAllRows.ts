import { Query } from 'appwrite'
import type { Models } from 'appwrite'

import { appwriteConfig } from './config'
import { getTables } from './client'

/** Appwrite's per-request ceiling. Asking for more is rejected. */
const MAX_PAGE_SIZE = 100

export interface ListAllOptions {
  /**
   * Stop after this many rows.
   *
   * Given as an option rather than a `Query.limit(n)` in `queries` on purpose:
   * this function appends its own page-size limit, and two `limit` clauses in
   * one request is unspecified behaviour — whichever one Appwrite honours, the
   * caller's intent is no longer expressed by the code.
   */
  max?: number
  /**
   * Guard against a runaway loop hammering the plan's request quota if a filter
   * ever fails to narrow. Reaching it is a bug, not a normal outcome, so it
   * throws rather than returning a quietly truncated list.
   */
  safetyLimit?: number
}

/**
 * Reads every row matching the queries, following the cursor to the end.
 *
 * `listRows` returns 25 rows by default and 100 at most, so any unpaginated
 * call silently truncates — which looks exactly like a catalogue with fewer
 * products in it. Cursor pagination is used rather than `offset` because an
 * offset walk re-scans from the start on every page and can skip or repeat rows
 * if something is written midway through.
 */
export async function listAllRows(
  tableId: string,
  queries: readonly string[] = [],
  options: ListAllOptions = {},
): Promise<readonly unknown[]> {
  const { max, safetyLimit = 5_000 } = options
  const tables = getTables()
  const rows: unknown[] = []
  let cursor: string | null = null

  for (;;) {
    const pageSize = max === undefined ? MAX_PAGE_SIZE : Math.min(max - rows.length, MAX_PAGE_SIZE)
    if (pageSize <= 0) return rows

    const page: Models.RowList<Models.DefaultRow> = await tables.listRows({
      databaseId: appwriteConfig.databaseId,
      tableId,
      queries: [
        ...queries,
        Query.limit(pageSize),
        ...(cursor === null ? [] : [Query.cursorAfter(cursor)]),
      ],
    })

    rows.push(...page.rows)

    // A short page is the last page.
    if (page.rows.length < pageSize) return rows
    if (max !== undefined && rows.length >= max) return rows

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
