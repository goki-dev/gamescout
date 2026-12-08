import type { ViewMode } from '../hooks/useViewMode'
import { CardsIcon, ListIcon } from './icons'

const OPTIONS: { mode: ViewMode; label: string; Icon: typeof CardsIcon }[] = [
  { mode: 'cards', label: 'Cards', Icon: CardsIcon },
  { mode: 'compact', label: 'Compact', Icon: ListIcon },
]

export function ViewToggle({ mode, onChange }: { mode: ViewMode; onChange: (mode: ViewMode) => void }) {
  return (
    <div className="flex overflow-hidden rounded-md border border-slate-700 text-sm" role="group" aria-label="Wishlist layout">
      {OPTIONS.map(({ mode: option, label, Icon }) => (
        <button
          key={option}
          type="button"
          onClick={() => onChange(option)}
          aria-pressed={mode === option}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 ${
            mode === option ? 'bg-slate-700 text-slate-100' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
          }`}
        >
          <Icon /> {label}
        </button>
      ))}
    </div>
  )
}
