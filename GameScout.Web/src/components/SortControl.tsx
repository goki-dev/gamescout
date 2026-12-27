import { SORTS, type SortKey, type SortMode } from '../lib/sorts'
import { ArrowDownIcon, ArrowUpIcon } from './icons'
import { Select } from './Select'

interface SortControlProps {
  sort: SortMode
  onChange: (sort: SortMode) => void
  /** Name of the list's own order, e.g. "Custom order". */
  customLabel: string
}

export function SortControl({ sort, onChange, customLabel }: SortControlProps) {
  const options = (Object.keys(SORTS) as SortKey[]).map((key) => ({ value: key, label: SORTS[key].label ?? customLabel }))
  const directions = SORTS[sort.key].directions
  return (
    <div className="flex items-center gap-1 text-sm">
      <span aria-hidden="true" className="mr-1 text-ink-400">
        Sort
      </span>
      <Select label="Sort" value={sort.key} options={options} onChange={(key) => onChange({ key, direction: SORTS[key].defaultDirection })} />
      {directions && (
        <button
          type="button"
          onClick={() => onChange({ ...sort, direction: sort.direction === 'asc' ? 'desc' : 'asc' })}
          title={directions[sort.direction]}
          aria-label={`Sort direction: ${directions[sort.direction]}. Click to reverse.`}
          className="rounded-lg border border-ink-700 p-2 text-ink-300 hover:border-ink-500 hover:text-ink-100"
        >
          {sort.direction === 'asc' ? <ArrowUpIcon /> : <ArrowDownIcon />}
        </button>
      )}
    </div>
  )
}
