import { SearchIcon } from './icons'

interface SearchBoxProps {
  value: string
  onChange: (value: string) => void
}

export function SearchBox({ value, onChange }: SearchBoxProps) {
  return (
    <label className="flex items-center gap-3 rounded-lg border border-ink-700 bg-ink-900 px-4 py-3 focus-within:border-gold-400/70 focus-within:ring-2 focus-within:ring-gold-400/20">
      <SearchIcon className="size-5 text-ink-500" />
      <span className="sr-only">Search Steam games</span>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => e.key === 'Escape' && onChange('')}
        placeholder="Search for a game on Steam…"
        className="w-full bg-transparent text-base text-ink-100 placeholder:text-ink-500 focus:outline-none"
        autoComplete="off"
      />
    </label>
  )
}
