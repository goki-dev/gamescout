import { useQueries } from '@tanstack/react-query'
import { useState } from 'react'
import { api } from '../../api/client'
import type { SuggestedGame } from '../../api/types'
import { commonTags, freshPicks } from '../../lib/suggestions'
import { CompassIcon } from '../icons'
import { ReviewScore } from '../ReviewScore'
import { Shelf, ShelfError, Tile } from './Shelf'
import type { ShelfContext } from './types'

/**
 * Games sharing the wishlist's most common tags. The browser picks the tags; the server only ever sees a tag, so the
 * wishlist stays here and Vercel can share each tag's answer between visitors.
 */
export function PicksShelf({ wishlistGames, wishlistIds }: ShelfContext) {
  const tags = commonTags(wishlistGames)
  const [selected, setSelected] = useState<number | null>(null)
  // One request per tag, so each chip can show its name. Steam only: no ITAD requests.
  const results = useQueries({
    queries: tags.map((tag) => ({ queryKey: ['suggest', tag.tagId], queryFn: () => api.getSuggestions(tag.tagId), staleTime: 6 * 60 * 60_000 })),
  })
  if (tags.length === 0) return <p className="text-sm text-ink-400">Scout's picks appear when at least two games on your list share a Steam tag.</p>

  const index = Math.max(0, tags.findIndex((tag) => tag.tagId === selected))
  const { data, isPending, isError } = results[index]
  const shown = freshPicks(data?.games ?? [], wishlistIds)

  return (
    <>
      <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1">
        <div role="group" aria-label="Tag" className="flex flex-wrap gap-1">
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
        <p className="text-xs text-ink-500">{data ? `${data.tagName} is on ${tags[index].count} of your games.` : `On ${tags[index].count} of your games.`}</p>
      </div>
      {isError ? (
        <ShelfError name="Scout's picks" />
      ) : (
        <Shelf isPending={isPending} empty="Nothing new to pick for this tag.">
          {shown.map((game) => (
            <PickTile key={game.appId} game={game} />
          ))}
        </Shelf>
      )}
    </>
  )
}

function PickTile({ game }: { game: SuggestedGame }) {
  return (
    <Tile href={game.url} imageUrl={game.imageUrl} fallbackIcon={<CompassIcon className="size-6" />} name={game.name} badge={game.isComingSoon ? 'Upcoming' : undefined}>
      {game.isComingSoon ? (
        <p className="text-sky-300">Coming {game.releaseDate ?? 'soon'}</p>
      ) : (
        <>
          <ReviewScore reviews={game.reviews} short className="text-xs" />
          <p className="flex items-baseline gap-1.5">
            <span className="text-ink-200">{game.isFree ? 'Free to play' : game.priceText}</span>
            {game.discountPercent > 0 && <span className="font-semibold text-emerald-300">-{game.discountPercent}%</span>}
          </p>
        </>
      )}
    </Tile>
  )
}
