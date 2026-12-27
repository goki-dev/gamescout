import type { Giveaway } from '../../api/types'
import { countFreeNow, freeWhen, STORES } from '../../lib/giveaways'
import { rarityStyle } from '../../lib/verdicts'
import { useFreeGames } from '../../hooks/useFreeGames'
import { GiftIcon } from '../icons'
import { Shelf, ShelfError, TabCount, Tile } from './Shelf'
import type { ShelfContext } from './types'

/** Asked for even while the board is closed: it's one small request, shared between visitors. */
export function FreeNowCount() {
  const { data } = useFreeGames(true)
  return <TabCount count={data ? countFreeNow(data) : null} />
}

export function FreeLootShelf({ wishlistIds }: Pick<ShelfContext, 'wishlistIds'>) {
  const { data: games = [], isPending, isError } = useFreeGames(true)
  if (isError) return <ShelfError name="free games" />
  return (
    <div style={rarityStyle('Free')}>
      <Shelf isPending={isPending} empty="No games are free to keep right now.">
        {games.map((game) => {
          const isUpcoming = game.startsAt !== null
          const isOnWishlist = game.appId !== null && wishlistIds.includes(game.appId)
          return (
            <Tile key={game.id} href={game.url} imageUrl={game.imageUrl} fallbackIcon={<GiftIcon className="size-6" />} name={game.name} badge={STORES[game.store]} isDimmed={isUpcoming}>
              <p className="flex flex-wrap items-baseline gap-x-1.5">
                {!isUpcoming && <span className="font-bold text-(--rarity)">Free</span>}
                {!isUpcoming && game.regularPriceText && <span className="text-ink-500 line-through">{game.regularPriceText}</span>}
                {isOnWishlist && <span className="font-medium text-(--rarity)">On your wishlist</span>}
              </p>
              <FreeWhen game={game} />
            </Tile>
          )
        })}
      </Shelf>
    </div>
  )
}

/** "Free until Dec 23", "Ends in 9h" or "Free in 2 days", with the exact time on hover. */
function FreeWhen({ game }: { game: Giveaway }) {
  const when = freeWhen(game)
  if (!when) return null
  return (
    <span title={when.title} className={`mt-0.5 block text-xs leading-tight ${when.isEndingSoon ? 'font-medium text-amber-300' : 'text-ink-500'}`}>
      {when.text}
    </span>
  )
}
