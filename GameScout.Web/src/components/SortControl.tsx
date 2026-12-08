import { DEFAULT_DIRECTION, type SortKey, type SortMode } from '../hooks/useSortMode'
import { ArrowDownIcon, ArrowUpIcon } from './icons'

const LABELS: Record<SortKey, string> = { custom: 'Custom order', price: 'Price', discount: 'Discount' }

function directionLabel({ key, direction }: SortMode) {
  if (key === 'price') return direction === 'asc' ? 'Cheapest first' : 'Most expensive first'
  return direction === 'desc' ? 'Biggest discount first' : 'Smallest discount first'
}

export function SortControl({ sort, onChange }: { sort: SortMode; onChange: (sort: SortMode) => void }) {
  return (
    <div className="flex items-center gap-1 text-sm">
      <label className="flex items-center gap-2">
        <span className="text-slate-400">Sort</span>
        <select
          value={sort.key}
          onChange={(e) => {
            const key = e.target.value as SortKey
            onChange({ key, direction: DEFAULT_DIRECTION[key] })
          }}
          className="rounded-md border border-slate-700 bg-slate-900 py-1.5 pl-2 pr-7 text-slate-200 focus:border-teal-400/70 focus:outline-none"
        >
          {(Object.keys(LABELS) as SortKey[]).map((key) => (
            <option key={key} value={key}>
              {LABELS[key]}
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
          className="rounded-md border border-slate-700 p-2 text-slate-300 hover:border-slate-500 hover:text-slate-100"
        >
          {sort.direction === 'asc' ? <ArrowUpIcon /> : <ArrowDownIcon />}
        </button>
      )}
    </div>
  )
}
