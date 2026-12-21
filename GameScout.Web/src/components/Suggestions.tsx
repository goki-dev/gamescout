import { useQueries } from '@tanstack/react-query'
import { useState } from 'react'
import { api } from '../api/client'
import type { StoreGame, SuggestedGame } from '../api/types'
import { commonTags } from '../lib/suggestions'
import { CompassIcon } from './icons'
import { ReviewScore } from './ReviewScore'

const MAX_RELEASED = 4
const MAX_UPCOMING = 2

/**
 * Games that share the wishlist's most common tags. The browser picks the tags; the server only ever sees a tag, so
 * the wishlist stays here and Vercel can share each tag's answer between visitors.
 */
export function SuggestionsList({ games, wishlistIds }: { games: StoreGame[]; wishlistIds: number[] }) {
  const tags = commonTags(games)
  const [selected, setSelected] = useState<number | null>(null)
  // One request per tag, so each chip can show its name. Steam only: no ITAD requests.
  const results = useQueries({
    queries: tags.map((tag) => ({
      queryKey: ['suggest', tag.tagId],
      queryFn: () => api.getSuggestions(tag.tagId),
      staleTime: 6 * 60 * 60_000,
    })),
  })

  if (tags.length === 0) {
    return <p className="px-1 text-sm text-ink-400">Suggestions appear when at least two games on your list share a Steam tag.</p>
  }
  const index = Math.max(0, tags.findIndex((tag) => tag.tagId === selected))
  const { data, isPending, isError } = results[index]
  const onList = new Set(wishlistIds)
  const fresh = (data?.games ?? []).filter((game) => !onList.has(game.appId))
  const shown = [...fresh.filter((g) => !g.isComingSoon).slice(0, MAX_RELEASED), ...fresh.filter((g) => g.isComingSoon).slice(0, MAX_UPCOMING)]

  return (
    <div>
      <div role="group" aria-label="Tag" className="mb-1 flex flex-wrap gap-1">
        {tags.map((tag, i) => (
          <button
            key={tag.tagId}
            type="button"
            aria-pressed={i === index}
            onClick={() => setSelected(tag.tagId)}
            className={`rounded-md px-2 py-0.5 text-xs ${i === index ? 'bg-white/10 text-ink-100' : 'text-ink-400 hover:text-ink-200'}`}
          >
            {results[i].data?.tagName ?? '…'}
          </button>
        ))}
      </div>
      <p className="mb-2 px-1 text-xs text-ink-500">
        {data ? `${data.tagName} is on ${tags[index].count} of your games.` : `On ${tags[index].count} of your games.`}
      </p>
      {isError && <p className="px-1 text-sm text-ink-400">Couldn't load suggestions. Try again later.</p>}
      <ul className="flex flex-col gap-1">
        {isPending
          ? Array.from({ length: 3 }, (_, i) => <li key={i} aria-hidden="true" className="h-16 animate-pulse rounded-md bg-ink-800/60" />)
          : shown.map((game) => <SuggestionRow key={game.appId} game={game} />)}
      </ul>
      {!isPending && !isError && shown.length === 0 && <p className="px-1 text-sm text-ink-400">Nothing new to suggest for this tag.</p>}
    </div>
  )
}

function SuggestionRow({ game }: { game: SuggestedGame }) {
  return (
    <li>
      <a href={game.url} target="_blank" rel="noreferrer" className="group flex items-center gap-3 rounded-lg p-1.5 hover:bg-white/5">
        {game.imageUrl ? (
          <img src={game.imageUrl} alt="" loading="lazy" className="aspect-[460/215] w-32 shrink-0 rounded object-cover" />
        ) : (
          <span className="grid aspect-[460/215] w-32 shrink-0 place-items-center rounded bg-ink-800 text-ink-500">
            <CompassIcon className="size-5" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <span className="line-clamp-2 text-sm font-medium leading-snug text-ink-100 group-hover:text-gold-300">{game.name}</span>
          {game.isComingSoon ? (
            <span className="mt-1 block text-xs leading-tight text-sky-300">Coming {game.releaseDate ?? 'soon'}</span>
          ) : (
            <ReviewScore reviews={game.reviews} short className="mt-1 text-xs leading-tight" />
          )}
          {!game.isComingSoon && (
            <span className="mt-0.5 flex items-baseline gap-1.5 text-xs leading-tight">
              <span className="text-ink-200">{game.isFree ? 'Free to play' : game.priceText}</span>
              {game.discountPercent > 0 && <span className="font-semibold text-emerald-300">-{game.discountPercent}%</span>}
            </span>
          )}
        </div>
      </a>
    </li>
  )
}
