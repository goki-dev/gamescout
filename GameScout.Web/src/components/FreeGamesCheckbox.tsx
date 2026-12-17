import { CheckIcon } from './icons'

interface FreeGamesCheckboxProps {
  count: number
  checked: boolean
  onChange: (checked: boolean) => void
}

export function FreeGamesCheckbox({ count, checked, onChange }: FreeGamesCheckboxProps) {
  return (
    <label className="group inline-flex cursor-pointer select-none items-center gap-2 py-1.5 text-sm sm:mx-2 text-slate-400 hover:text-slate-200">
      <span className="grid place-items-center">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="peer col-start-1 row-start-1 size-4 cursor-pointer appearance-none rounded border border-slate-600 bg-slate-900 transition-colors checked:border-teal-400 checked:bg-teal-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-400 group-hover:border-slate-400"
        />
        <CheckIcon className="pointer-events-none invisible col-start-1 row-start-1 size-3 text-slate-950 peer-checked:visible" strokeWidth={4} />
      </span>
      Show free games
      <span className="rounded-full bg-slate-800 px-1.5 py-px text-[11px] tabular-nums text-slate-400">{count}</span>
    </label>
  )
}
