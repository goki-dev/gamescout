import { useEffect, useRef, useState } from 'react'
import type { GameSearchResult } from '../api/types'
import { useDebouncedValue } from '../hooks/useDebouncedValue'
import { MIN_QUERY_LENGTH, useAddToWishlist, useGameSearch } from '../hooks/useGames'
import { CheckIcon, PlusIcon, SearchIcon } from './icons'
import { PriceTag } from './PriceTag'

export function SearchPanel() {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const debounced = useDebouncedValue(query, 300)
  const search = useGameSearch(debounced)
  const add = useAddToWishlist()
  const containerRef = useRef<HTMLDivElement>(null)

  // Close the results when clicking anywhere else.
  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [])

  const showResults = open && debounced.trim().length >= MIN_QUERY_LENGTH
  const results = search.data ?? []

  return (
    <div ref={containerRef} className="relative">
      <label className="flex items-center gap-3 rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 focus-within:border-teal-400/70 focus-within:ring-2 focus-within:ring-teal-400/20">
        <SearchIcon className="size-5 text-slate-500" />
        <span className="sr-only">Search Steam games</span>
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
          placeholder="Search Steam to add a game…"
          className="w-full bg-transparent text-base text-slate-100 placeholder:text-slate-500 focus:outline-none"
          autoComplete="off"
        />
        {search.isFetching && <span className="size-4 animate-spin rounded-full border-2 border-slate-600 border-t-teal-400" />}
      </label>

      {showResults && (
        <div className="absolute inset-x-0 top-full z-20 mt-2 max-h-[min(28rem,70vh)] overflow-y-auto rounded-lg border border-slate-700 bg-slate-900 shadow-2xl shadow-black/50">
          {search.isError ? (
            <p className="px-4 py-6 text-sm text-rose-300">{search.error.message}</p>
          ) : results.length === 0 ? (
            <p className="px-4 py-6 text-sm text-slate-400">{search.isFetching ? 'Searching…' : 'No games found.'}</p>
          ) : (
            <ul className="divide-y divide-slate-800">
              {results.map((game) => (
                <SearchResultRow
                  key={game.appId}
                  game={game}
                  adding={add.isPending && add.variables === game.appId}
                  error={add.isError && add.variables === game.appId ? add.error.message : null}
                  onAdd={() => add.mutate(game.appId)}
                />
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}

interface SearchResultRowProps {
  game: GameSearchResult
  adding: boolean
  error: string | null
  onAdd: () => void
}

function SearchResultRow({ game, adding, error, onAdd }: SearchResultRowProps) {
  return (
    <li className="flex items-center gap-3 px-3 py-2.5">
      {game.imageUrl ? (
        <img src={game.imageUrl} alt="" className="h-10 w-[107px] shrink-0 rounded object-cover" loading="lazy" />
      ) : (
        <div className="h-10 w-[107px] shrink-0 rounded bg-slate-800" />
      )}
      <div className="min-w-0 flex-1">
        <a href={game.storeUrl} target="_blank" rel="noreferrer" className="block truncate text-sm font-medium text-slate-100 hover:text-teal-300">
          {game.name}
        </a>
        <PriceTag price={game.price} />
        {error && <p className="text-xs text-rose-300">{error}</p>}
      </div>
      {game.isOnWishlist ? (
        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-teal-300">
          <CheckIcon /> On wishlist
        </span>
      ) : (
        <button
          type="button"
          onClick={onAdd}
          disabled={adding}
          className="inline-flex shrink-0 items-center gap-1 rounded-md bg-teal-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-teal-400 disabled:opacity-60"
        >
          <PlusIcon /> {adding ? 'Adding…' : 'Add'}
        </button>
      )}
    </li>
  )
}
