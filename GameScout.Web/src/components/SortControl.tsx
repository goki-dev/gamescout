import { DEFAULT_DIRECTION, type SortKey, type SortMode } from '../hooks/useSortMode'
import { ArrowDownIcon, ArrowUpIcon } from './icons'
import { Select } from './Select'

const LABELS = { price: 'Price', discount: 'Discount', rarity: 'Rarity' }

function directionLabel({ key, direction }: SortMode) {
  if (key === 'rarity') return direction === 'desc' ? 'Rarest first' : 'Most common first'
  if (key === 'price') return direction === 'asc' ? 'Cheapest first' : 'Most expensive first'
  return direction === 'desc' ? 'Biggest discount first' : 'Smallest discount first'
}

interface SortControlProps {
  sort: SortMode
  onChange: (sort: SortMode) => void
  /** Name of the list's own order, e.g. "Custom order". */
  customLabel: string
}

export function SortControl({ sort, onChange, customLabel }: SortControlProps) {
  const labels: Record<SortKey, string> = { custom: customLabel, ...LABELS }
  return (
    <div className="flex items-center gap-1 text-sm">
      <span aria-hidden="true" className="mr-1 text-ink-400">
        Sort
      </span>
      <Select
        label="Sort"
        value={sort.key}
        options={(Object.keys(labels) as SortKey[]).map((key) => ({ value: key, label: labels[key] }))}
        onChange={(key) => onChange({ key, direction: DEFAULT_DIRECTION[key] })}
      />
      {sort.key !== 'custom' && (
        <button
          type="button"
          onClick={() => onChange({ ...sort, direction: sort.direction === 'asc' ? 'desc' : 'asc' })}
          title={directionLabel(sort)}
          aria-label={`Sort direction: ${directionLabel(sort)}. Click to reverse.`}
          className="rounded-lg border border-ink-700 p-2 text-ink-300 hover:border-ink-500 hover:text-ink-100"
        >
          {sort.direction === 'asc' ? <ArrowUpIcon /> : <ArrowDownIcon />}
        </button>
      )}
    </div>
  )
}
