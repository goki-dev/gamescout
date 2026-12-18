import { DEFAULT_DIRECTION, type SortKey, type SortMode } from '../hooks/useSortMode'
import { ArrowDownIcon, ArrowUpIcon } from './icons'

const LABELS = { rarity: 'Rarity', price: 'Price', discount: 'Discount' }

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
      <label className="flex items-center gap-2">
        <span className="text-ink-400">Sort</span>
        <select
          value={sort.key}
          onChange={(e) => {
            const key = e.target.value as SortKey
            onChange({ key, direction: DEFAULT_DIRECTION[key] })
          }}
          className="rounded-md border border-ink-700 bg-ink-900 py-1.5 pl-2 pr-7 text-ink-200 focus:border-gold-400/70 focus:outline-none"
        >
          {(Object.keys(labels) as SortKey[]).map((key) => (
            <option key={key} value={key}>
              {labels[key]}
            </option>
          ))}
        </select>
      </label>
      {sort.key !== 'custom' && (
        <button
          type="button"
          onClick={() => onChange({ ...sort, direction: sort.direction === 'asc' ? 'desc' : 'asc' })}
          title={directionLabel(sort)}
          aria-label={`Sort direction: ${directionLabel(sort)}. Click to reverse.`}
          className="rounded-md border border-ink-700 p-2 text-ink-300 hover:border-ink-500 hover:text-ink-100"
        >
          {sort.direction === 'asc' ? <ArrowUpIcon /> : <ArrowDownIcon />}
        </button>
      )}
    </div>
  )
}
