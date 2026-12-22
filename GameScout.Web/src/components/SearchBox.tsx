import { SearchIcon } from './icons'

interface SearchBoxProps {
  value: string
  onChange: (value: string) => void
}

export function SearchBox({ value, onChange }: SearchBoxProps) {
  return (
    // Sits in the header over the art, so it's glass rather than solid.
    <label className="flex items-center gap-2.5 rounded-full border border-white/10 bg-ink-950/60 px-4 py-2.5 backdrop-blur-md transition-colors focus-within:border-gold-400/70 focus-within:bg-ink-950/85 focus-within:ring-2 focus-within:ring-gold-400/20">
      <SearchIcon className="size-4.5 shrink-0 text-ink-400" />
      <span className="sr-only">Search Steam games</span>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => e.key === 'Escape' && onChange('')}
        placeholder="Search for a game on Steam…"
        className="w-full bg-transparent text-[0.95rem] text-ink-100 placeholder:text-ink-400 focus:outline-none"
        autoComplete="off"
      />
    </label>
  )
}
