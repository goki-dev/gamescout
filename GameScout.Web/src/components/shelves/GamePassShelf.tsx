import type { GamePassGame } from '../../api/types'
import { formatCountdown } from '../../lib/format'
import { useGamePass } from '../../hooks/useGamePass'
import { GamepadIcon } from '../icons'
import { Shelf, ShelfError, TabCount, Tile } from './Shelf'

/** Asked for even while the board is closed: the same lists tag the wishlist's cards. */
export function ComingCount() {
  const { data } = useGamePass()
  return <TabCount count={data?.coming.length} />
}

export function GamePassShelf() {
  const { data, isPending, isError } = useGamePass()
  if (isError) return <ShelfError name="Game Pass" />
  return (
    <>
      <Shelf isPending={isPending} empty="Nothing is coming to or leaving Game Pass right now.">
        {[...(data?.coming ?? []).map((game) => <GamePassTile key={`coming-${game.id}`} game={game} isLeaving={false} />),
          ...(data?.leaving ?? []).map((game) => <GamePassTile key={`leaving-${game.id}`} game={game} isLeaving />)]}
      </Shelf>
      {data && <p className="mt-1 text-xs text-ink-500">From Xbox's {data.market} store: Microsoft doesn't publish these lists for the Philippines. Dates are release dates.</p>}
    </>
  )
}

function GamePassTile({ game, isLeaving }: { game: GamePassGame; isLeaving: boolean }) {
  // Only an upcoming release date says something useful; older ones are when the game first came out.
  const release = !isLeaving && game.releaseDate ? formatCountdown(game.releaseDate) : null
  return (
    <Tile href={game.url} imageUrl={game.imageUrl} fallbackIcon={<GamepadIcon className="size-6" />} name={game.name} badge={isLeaving ? 'Leaving soon' : 'Coming'}>
      {isLeaving ? (
        <p className="text-amber-300">Leaving Game Pass soon</p>
      ) : release ? (
        <p className="text-ink-400" title={release.exact}>
          Out {release.text}
        </p>
      ) : (
        <p className="text-ink-400">Coming to Game Pass</p>
      )}
    </Tile>
  )
}
