import type { ReactNode } from 'react'

import { EmptyState } from '@/components/feedback/EmptyState'
import { ErrorState } from '@/components/feedback/ErrorState'

import { Skeleton } from './Skeleton'

import './data-table.css'

export interface DataTableColumn<T> {
  /** Stable identity for the column. Not rendered. */
  key: string
  header: ReactNode
  render: (row: T) => ReactNode
  /** Numbers, prices and counts read better right-aligned. */
  align?: 'start' | 'end'
  /** Any CSS length, applied to the column. */
  width?: string
  /**
   * `secondary` columns are hidden on narrow screens. Use it for detail that
   * supports the row rather than identifies it — never for the column somebody
   * came to the table to read.
   */
  priority?: 'primary' | 'secondary'
}

interface DataTableProps<T> {
  /**
   * The table's accessible name. Required, and visually hidden by default: a
   * table with no name is announced as "table" and nothing else, which in a
   * panel of six tables is useless.
   */
  caption: string
  /** Shows the caption above the table as well as announcing it. */
  captionVisible?: boolean
  columns: readonly DataTableColumn<T>[]
  rows: readonly T[]
  /** Stable key per row. An array index would reorder wrongly on a refetch. */
  getRowId: (row: T) => string

  isPending?: boolean
  isError?: boolean
  error?: unknown
  onRetry?: () => void

  emptyTitle?: string
  emptyDescription?: string
  /** A button or link offered alongside the empty message. */
  emptyAction?: ReactNode

  skeletonRows?: number
  className?: string
}

/**
 * A table with its four states built in.
 *
 * ## Why an abstraction at all, before there is any data
 *
 * Six admin screens are going to show a list of records, and the part that
 * always goes wrong is not the rows — it is everything else. Loading, empty and
 * failed states get written last, per screen, by whoever is closest to
 * finishing, and end up different on every page. Fixing that afterwards means
 * touching six files; fixing it here means touching one.
 *
 * ## What it deliberately does not do
 *
 * No sorting, no pagination, no row selection, no inline editing. Those are
 * shaped by the queries behind them — what the backend can order by, how it
 * pages — and inventing them now would mean guessing twice: once at the API and
 * once at the interaction. They arrive with the data.
 *
 * ## Accessibility
 *
 * The scroll container is a labelled `region` with `tabIndex={0}`, so a
 * keyboard user can scroll a wide table sideways. Without it, content past the
 * right edge is reachable with a mouse and by nothing else. The cost is one tab
 * stop on tables that happen to fit; that is the recommended trade, and it is
 * why the region carries a name rather than being an unexplained stop.
 *
 * Loading rows are skeletons hidden from assistive technology, with the busy
 * state announced once from the container instead of forty times.
 */
export function DataTable<T>({
  caption,
  captionVisible = false,
  columns,
  rows,
  getRowId,
  isPending = false,
  isError = false,
  error,
  onRetry,
  emptyTitle = 'Nothing here yet',
  emptyDescription,
  emptyAction,
  skeletonRows = 5,
  className,
}: DataTableProps<T>) {
  const span = columns.length

  function cellClass(column: DataTableColumn<T>, kind: 'th' | 'td') {
    return [
      `data-table__${kind}`,
      column.align === 'end' ? 'data-table__cell--end' : null,
      column.priority === 'secondary' ? 'data-table__cell--secondary' : null,
    ]
      .filter(Boolean)
      .join(' ')
  }

  return (
    <div
      className={['data-table', className].filter(Boolean).join(' ')}
      role="region"
      aria-label={caption}
      tabIndex={0}
      {...(isPending ? { 'aria-busy': true } : {})}
    >
      <table className="data-table__table">
        <caption className={captionVisible ? 'data-table__caption' : 'data-table__caption-sr'}>
          {caption}
        </caption>

        <thead className="data-table__head">
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={cellClass(column, 'th')}
                {...(column.width ? { style: { width: column.width } } : {})}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>

        <tbody className="data-table__body">
          {isError ? (
            <tr>
              <td colSpan={span} className="data-table__state">
                <ErrorState
                  error={error}
                  title="This didn't load"
                  description="Something went wrong fetching these records. Nothing has been changed — try again."
                  bare
                  size="sm"
                  showHomeLink={false}
                  {...(onRetry ? { onRetry } : {})}
                />
              </td>
            </tr>
          ) : isPending ? (
            Array.from({ length: skeletonRows }, (_, rowIndex) => (
              <tr key={rowIndex} className="data-table__row">
                {columns.map((column) => (
                  <td key={column.key} className={cellClass(column, 'td')}>
                    <Skeleton width={column.align === 'end' ? '3rem' : '70%'} />
                  </td>
                ))}
              </tr>
            ))
          ) : rows.length === 0 ? (
            <tr>
              <td colSpan={span} className="data-table__state">
                <EmptyState
                  title={emptyTitle}
                  size="sm"
                  {...(emptyDescription !== undefined ? { description: emptyDescription } : {})}
                  {...(emptyAction !== undefined ? { action: emptyAction } : {})}
                />
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr key={getRowId(row)} className="data-table__row">
                {columns.map((column) => (
                  <td key={column.key} className={cellClass(column, 'td')}>
                    {column.render(row)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}
