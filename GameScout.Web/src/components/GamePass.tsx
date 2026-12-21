import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { api } from '../api/client'
import type { GamePassGame } from '../api/types'
import { formatCountdown } from '../lib/format'
import { GamepadIcon } from './icons'

/** Xbox green, so the section reads as Microsoft's, not Steam's. */
export const XBOX_GREEN = '#3fae3f'
type ListName = 'coming' | 'leaving'
const LIST_LABELS: Record<ListName, string> = { coming: 'Coming', leaving: 'Leaving soon' }

/** Game Pass lists, shared by the section and the tags on wishlist cards. The server checks every few hours. */
export const useGamePass = () => useQuery({ queryKey: ['gamepass'], queryFn: api.getGamePass, staleTime: 60 * 60_000 })

/** Games coming to Xbox Game Pass and leaving it soon. */
export function GamePassList() {
  const { data, isPending, isError } = useGamePass()
  const [list, setList] = useState<ListName>('coming')

  if (isError) return <p className="px-1 text-sm text-ink-400">Couldn't load Game Pass. Try again later.</p>
  const games = data?.[list] ?? []

  return (
    <div>
      <div role="group" aria-label="Game Pass list" className="mb-2 flex gap-1">
        {(Object.keys(LIST_LABELS) as ListName[]).map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={list === option}
            onClick={() => setList(option)}
            className={`rounded-md px-2 py-0.5 text-xs ${list === option ? 'bg-white/10 text-ink-100' : 'text-ink-400 hover:text-ink-200'}`}
          >
            {LIST_LABELS[option]}
            {data && <span className="ml-1 text-ink-500">{data[option].length}</span>}
          </button>
        ))}
      </div>
      <ul className="flex flex-col gap-1">
        {isPending
          ? Array.from({ length: 3 }, (_, i) => <li key={i} aria-hidden="true" className="h-16 animate-pulse rounded-md bg-ink-800/60" />)
          : games.map((game) => <GamePassRow key={game.id} game={game} isLeaving={list === 'leaving'} />)}
      </ul>
      {!isPending && games.length === 0 && <p className="px-1 text-sm text-ink-400">Nothing on this list right now.</p>}
      {data && (
        <p className="mt-2 px-1 text-[11px] leading-snug text-ink-500">
          From Xbox's {data.market} store: Microsoft doesn't publish these lists for the Philippines. Dates are release dates.
        </p>
      )}
    </div>
  )
}

function GamePassRow({ game, isLeaving }: { game: GamePassGame; isLeaving: boolean }) {
  // Only an upcoming release date says something useful; older ones are when the game first came out.
  const release = !isLeaving && game.releaseDate ? formatCountdown(game.releaseDate) : null
  return (
    <li>
      <a href={game.url} target="_blank" rel="noreferrer" className="group flex items-center gap-3 rounded-lg p-1.5 hover:bg-white/5">
        {game.imageUrl ? (
          <img src={game.imageUrl} alt="" loading="lazy" className="aspect-video w-32 shrink-0 rounded object-cover" />
        ) : (
          <span className="grid aspect-video w-32 shrink-0 place-items-center rounded bg-ink-800 text-ink-500">
            <GamepadIcon className="size-5" />
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 text-sm font-medium leading-snug text-ink-100 group-hover:text-gold-300">{game.name}</span>
          <span className="mt-1 block text-xs leading-tight text-ink-400">
            {isLeaving ? 'Leaving Game Pass soon' : release ? <span title={release.exact}>Out {release.text}</span> : 'Coming to Game Pass'}
          </span>
        </span>
      </a>
    </li>
  )
}
