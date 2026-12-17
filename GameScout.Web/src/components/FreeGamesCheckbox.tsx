import { CheckIcon } from './icons'

interface FreeGamesCheckboxProps {
  count: number
  checked: boolean
  onChange: (checked: boolean) => void
}

export function FreeGamesCheckbox({ count, checked, onChange }: FreeGamesCheckboxProps) {
  return (
    <label className="group inline-flex cursor-pointer select-none items-center gap-2 py-1.5 text-sm sm:mx-2 text-ink-400 hover:text-ink-200">
      <span className="grid place-items-center">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="peer col-start-1 row-start-1 size-4 cursor-pointer appearance-none rounded border border-ink-600 bg-ink-900 transition-colors checked:border-gold-400 checked:bg-gold-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400 group-hover:border-ink-400"
        />
        <CheckIcon className="pointer-events-none invisible col-start-1 row-start-1 size-3 text-ink-950 peer-checked:visible" strokeWidth={4} />
      </span>
      Show free games
      <span className="rounded-full bg-ink-800 px-1.5 py-px text-[11px] tabular-nums text-ink-400">{count}</span>
    </label>
  )
}
