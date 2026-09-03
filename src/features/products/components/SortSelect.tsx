import { Select } from '@/components/ui'
import { SORT_LABELS, SORT_OPTIONS, isSortOption } from '../types'
import type { SortOption } from '../types'

interface SortSelectProps {
  value: SortOption
  onChange: (sort: SortOption) => void
  className?: string
}

/**
 * The listing's sort control.
 *
 * A native `<select>` on purpose: it gets the platform picker on a phone, full
 * keyboard support, and correct announcement, none of which a custom dropdown
 * gets for free. Four options do not justify building one.
 *
 * The change handler narrows the raw string rather than casting it, so a value
 * that is somehow not a sort option is ignored instead of putting the listing
 * into a state the sorter cannot handle.
 */
export function SortSelect({ value, onChange, className }: SortSelectProps) {
  return (
    <Select
      label="Sort by"
      value={value}
      size="sm"
      {...(className !== undefined ? { className } : {})}
      onChange={(event) => {
        const next = event.target.value
        if (isSortOption(next)) onChange(next)
      }}
    >
      {SORT_OPTIONS.map((option) => (
        <option key={option} value={option}>
          {SORT_LABELS[option]}
        </option>
      ))}
    </Select>
  )
}
