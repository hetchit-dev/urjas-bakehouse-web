/**
 * Customer-facing order numbers: `UB-2026-00125`.
 *
 * ## Why a counter and not a random string
 *
 * The number is read aloud at a pickup counter and typed into a phone by
 * someone holding a cake box. Short and sequential is worth a great deal there,
 * and it is what the brief asks for.
 *
 * ## How it cannot collide
 *
 * Three independent layers, in order of when they act:
 *
 * 1. **`incrementRowColumn` is atomic in the database.** It is a single
 *    `UPDATE ... SET value = value + 1` returning the new value, not a
 *    read-modify-write from this process, so two executions racing get two
 *    different numbers. Verified against this project: fifty concurrent
 *    increments returned fifty distinct values, 2 through 51, and the stored
 *    value ended at exactly 51.
 * 2. **`orders.orderNumber` carries a unique index.** If layer 1 were ever
 *    wrong — a restored backup that rewound the counter, a hand-edited row —
 *    the second order to claim a number is refused by the database rather than
 *    written.
 * 3. **The caller retries.** A refusal at layer 2 means the number was taken,
 *    so `orders.js` takes a fresh one and tries again, a bounded number of
 *    times.
 *
 * ## Gaps are fine; duplicates are not
 *
 * The number is claimed **before** the order is written and is not returned to
 * the pool if that write fails. So the sequence has holes in it — a failed
 * submission burns a number. That is the correct trade: a hole is a curiosity,
 * whereas returning a number to the pool means two orders can hold it at once,
 * which is a wrong receipt.
 *
 * ## What it is not
 *
 * It is not a secret. `UB-2026-00126` is one more than the last one, so anybody
 * can name a number that exists, and the count of orders the bakehouse has
 * taken is legible from any receipt. Nothing is allowed to be reachable by
 * order number alone: `orders` rows carry per-row read permission for their
 * buyer, and a guest lookup requires the number **and** the email address.
 */

const PAD_TO = 5

/**
 * The calendar year at the bakehouse, not at the server.
 *
 * An order placed at 8pm on 31 December in Toronto is already 1 January in UTC.
 * Numbering it `UB-2027-00001` while the shop is still open on New Year's Eve
 * would be wrong on the receipt and wrong in the year's bookkeeping.
 */
export function bakehouseYear(now, timeZone) {
  const formatted = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric' }).format(now)
  const year = Number.parseInt(formatted, 10)
  return Number.isFinite(year) ? year : now.getUTCFullYear()
}

export const counterKeyForYear = (year) => `order_number_${String(year)}`

/**
 * Formats a sequence number.
 *
 * Padded to five digits, and simply longer beyond that: `UB-2026-100000` is
 * still unique and still sorts after `UB-2026-99999`. Truncating to keep the
 * shape would be the one failure that actually matters.
 */
export const formatOrderNumber = (year, sequence) =>
  `UB-${String(year)}-${String(sequence).padStart(PAD_TO, '0')}`

/**
 * Takes the next number for the year, creating the counter on first use.
 *
 * The create-on-miss path is written so that two executions arriving in the
 * same instant of a new year cannot both start at 1: `createRow` with an
 * explicit row id is exclusive, so exactly one of them creates the counter and
 * every other one is refused with a 409 and increments the row that now exists.
 *
 * `upsertRow` would be shorter and wrong — it would happily reset a counter
 * that had reached 40 back to 0, and hand out forty numbers a second time.
 */
export async function claimOrderNumber(tables, config, { now = new Date(), timeZone } = {}) {
  const year = bakehouseYear(now, timeZone)
  const key = counterKeyForYear(year)
  const params = {
    databaseId: config.databaseId,
    tableId: config.tables.counters,
    rowId: key,
    column: 'value',
    value: 1,
  }

  try {
    const row = await tables.incrementRowColumn(params)
    return { year, sequence: row.value, orderNumber: formatOrderNumber(year, row.value) }
  } catch (error) {
    if (error?.code !== 404) throw error
  }

  try {
    await tables.createRow({
      databaseId: config.databaseId,
      tableId: config.tables.counters,
      rowId: key,
      data: { key, value: 1 },
    })
    return { year, sequence: 1, orderNumber: formatOrderNumber(year, 1) }
  } catch (error) {
    if (error?.code !== 409) throw error
  }

  const row = await tables.incrementRowColumn(params)
  return { year, sequence: row.value, orderNumber: formatOrderNumber(year, row.value) }
}
