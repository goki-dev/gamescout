import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { GameDetails } from '../api/types'
import { formatDate } from '../lib/format'
import { lastSaleText } from '../lib/lastSale'
import { resetPointer, trackPointer } from '../lib/pointer'
import { glows, rarityStyle } from '../lib/verdicts'
import { GripIcon, XIcon } from './icons'
import { BundleChip } from './BundleChip'
import { InsightStats } from './InsightStats'
import { PriceHistoryButton } from './PriceHistory'
import { PriceTag } from './PriceTag'
import { GamePassTag } from './GamePassTag'
import { ReviewScore } from './ReviewScore'
import { SaleEnds } from './SaleEnds'
import { SkeletonBar } from './Skeletons'
import { Stardust } from './Stardust'
import { VerdictBanner } from './VerdictBadge'

interface WishlistCardProps {
  game: GameDetails
  /** False while the list is sorted by price or discount. */
  canDrag: boolean
  /** Leave out when games can't be removed, as in the top sales. */
  onRemove?: () => void
  /** Place among Steam's best sellers, shown in the top-left corner. */
  rank?: number
  /** The large card for the first deal in the list. */
  featured?: boolean
}

function releaseLabel(game: GameDetails) {
  if (!game.releaseDate) return game.isComingSoon ? 'Coming soon' : null
  return game.isComingSoon ? `Coming ${game.releaseDate}` : `Released ${game.releaseDate}`
}

export function WishlistCard({ game, canDrag, rank, onRemove, featured = false }: WishlistCardProps) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: game.appId,
  })
  const release = releaseLabel(game)
  const { insights } = game

  const lastSale = lastSaleText(game)
  const isChecking = insights.recommendation.verdict === 'Checking'
  const { verdict, reason } = insights.recommendation
  const isGlowing = glows(verdict)

  return (
    <li
      ref={setNodeRef}
      onPointerMove={trackPointer}
      onPointerLeave={resetPointer}
      // Translate only: cards differ in size, and the default transform would stretch them while dragging.
      style={{ ...rarityStyle(verdict), transform: CSS.Translate.toString(transform), transition }}
      className={`relative flex min-w-0 ${isDragging ? 'z-10 opacity-90' : 'loot-hover'} ${
        featured ? 'sm:col-span-2 lg:col-span-1 lg:row-span-2' : ''
      }`}
    >
      {isGlowing && <Stardust />}
      {/* The <li> stays put while this lifts, so the card doesn't slip out from under the pointer at its edge. */}
      <div className="loot-lift relative flex min-w-0 flex-1">
        <div aria-hidden="true" className={`loot-breath ${isGlowing ? 'loot-steady' : ''}`} />
        <div
          className={`loot-card relative flex min-w-0 flex-1 flex-col overflow-hidden rounded-xl ${isGlowing ? 'loot-glow' : ''}`}
        >
          <a
            href={game.storeUrl}
            target="_blank"
            rel="noreferrer"
            tabIndex={-1}
            aria-hidden="true"
            className={`block overflow-hidden ${featured ? 'lg:relative lg:min-h-52 lg:flex-1' : ''}`}
          >
            {game.headerImageUrl ? (
              <picture>
                {/* The featured card is tall on wide screens, where the poster fits better. */}
                {featured && game.posterImageUrl && <source media="(min-width: 64rem)" srcSet={game.posterImageUrl} />}
                <img
                  src={game.headerImageUrl}
                  alt=""
                  className={`aspect-[460/215] w-full object-cover ${featured ? 'lg:absolute lg:inset-0 lg:aspect-auto lg:h-full' : ''}`}
                  loading="lazy"
                />
              </picture>
            ) : (
              <div className="aspect-[460/215] w-full bg-ink-800" />
            )}
          </a>

          {rank !== undefined && !canDrag && <RankBadge rank={rank} />}
          {canDrag && (
            <button
              type="button"
              ref={setActivatorNodeRef}
              {...attributes}
              {...listeners}
              aria-label={`Reorder ${game.name}`}
              className="absolute left-2 top-2 cursor-grab touch-none rounded-md bg-ink-950/75 p-1.5 text-ink-200 hover:bg-ink-950 active:cursor-grabbing"
            >
              <GripIcon />
            </button>
          )}
          {onRemove && (
            <button
              type="button"
              onClick={onRemove}
              aria-label={`Remove ${game.name} from wishlist`}
              className="absolute right-2 top-2 rounded-md bg-ink-950/75 p-1.5 text-ink-200 hover:bg-ink-950 hover:text-rose-300"
            >
              <XIcon />
            </button>
          )}

          <VerdictBanner verdict={verdict} large={featured} />

          <div className={`flex flex-1 flex-col ${featured ? 'gap-4 p-5 lg:flex-none' : 'gap-2.5 p-4'}`}>
            <div className="flex flex-col gap-1">
              <a
                href={game.storeUrl}
                target="_blank"
                rel="noreferrer"
                className={`font-display font-bold leading-tight text-ink-100 hover:text-gold-300 ${
                  featured ? 'text-2xl lg:text-3xl' : 'line-clamp-2 text-xl'
                }`}
              >
                {game.name}
              </a>
              {release && <p className={`text-xs ${game.isComingSoon ? 'text-sky-300' : 'text-ink-500'}`}>{release}</p>}
              <ReviewScore reviews={game.reviews} className={featured ? 'text-sm' : 'text-xs'} />
              <GamePassTag name={game.name} className="mt-1" />
            </div>

            {isChecking ? (
              <SkeletonBar className="h-4 w-full" />
            ) : (
              <p className={`leading-snug text-ink-400 ${featured ? 'text-base' : 'text-sm'}`}>{reason}</p>
            )}

            <div className="mt-auto flex flex-col gap-3 pt-1">
              {!game.isFree && (
                <InsightStats insights={insights} discountPercent={game.price?.discountPercent ?? 0} featured={featured} isLoading={isChecking} />
              )}
              {isChecking && !game.isFree && <SkeletonBar className="h-3.5 w-4/5" />}
              {lastSale && <p className={`text-ink-400 ${featured ? 'text-sm' : 'text-xs'}`}>{lastSale}</p>}
              <div className="@container flex flex-col gap-1">
                <div className="flex items-end justify-between gap-2">
                  <PriceTag price={game.price} isFree={game.isFree} size={featured ? 'xl' : 'lg'} />
                  {!game.isFree && !isChecking && <PriceHistoryButton game={game} allTimeLow={insights.allTimeLow} />}
                </div>
                <div className="flex min-h-5 flex-wrap items-center gap-x-3 gap-y-1">
                  <SaleEnds endsAt={game.saleEndsAt} />
                  <BundleChip deal={game.bundleDeal} price={game.price} />
                </div>
              </div>
              {insights.hasLimitedHistory && insights.historyStartsAt && (
                <p className="text-xs text-ink-500">Price history since {formatDate(insights.historyStartsAt)}</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </li>
  )
}

/** "#1", with the top three in gold. */
function RankBadge({ rank }: { rank: number }) {
  return (
    <span
      title={`#${rank} best seller on Steam`}
      className={`absolute left-2 top-2 rounded-md bg-ink-950/80 px-2 py-0.5 font-loot text-sm font-bold tabular-nums backdrop-blur-sm ${
        rank <= 3 ? 'text-gold-300' : 'text-ink-100'
      }`}
    >
      <span className="sr-only">Best seller </span>#{rank}
    </span>
  )
}
