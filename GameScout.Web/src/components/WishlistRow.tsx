import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { GameDetails, PriceLow } from '../api/types'
import { formatDate, formatMoney } from '../lib/format'
import { lastSaleText } from '../lib/lastSale'
import { saleStanding } from '../lib/saleStanding'
import { rarityStyle } from '../lib/verdicts'
import { BundleChip } from './BundleChip'
import { CheaperElsewhere } from './CheaperElsewhere'
import { GripIcon, XIcon } from './icons'
import { PriceTag } from './PriceTag'
import { GamePassTag } from './GamePassTag'
import { PriceHistoryButton } from './PriceHistory'
import { ReviewScore } from './ReviewScore'
import { SaleEnds } from './SaleEnds'
import { VerdictBadge } from './VerdictBadge'

/**
 * Column layout shared by the header and every row so they line up on wide screens:
 * handle · thumbnail · title · price · best ever · verdict · remove.
 * Below lg, rows collapse to handle · thumbnail · details · remove.
 */
export const COMPACT_GRID =
  'grid grid-cols-[1.25rem_4.5rem_minmax(0,1fr)_1.5rem] items-center gap-x-3 lg:grid-cols-[1.25rem_5.75rem_minmax(0,1fr)_12rem_6.5rem_9.75rem_1.5rem]'

export function CompactHeader() {
  return (
    <div className={`${COMPACT_GRID} hidden border-b border-l-4 border-b-ink-800 border-l-transparent bg-ink-900 px-3 py-2 text-xs text-ink-400 lg:grid`}>
      <span />
      <span />
      <span>Game</span>
      <span>Price</span>
      <span className="text-right">Best ever</span>
      <span>Verdict</span>
      <span />
    </div>
  )
}

function lowText(low: PriceLow | null) {
  return low ? `-${low.discountPercent}%` : '—'
}

function BestEverCell({ low, currency }: { low: PriceLow | null; currency: string | null }) {
  return (
    <span
      className="hidden text-right text-sm tabular-nums text-ink-300 lg:flex lg:flex-col"
      title={low && currency ? `Best ever: ${formatMoney(low.priceCents, currency)}` : undefined}
    >
      {lowText(low)}
      {low && <span className="text-xs text-ink-500">{formatDate(low.seenAt)}</span>}
    </span>
  )
}

interface WishlistRowProps {
  game: GameDetails
  /** False while the list is sorted by price or discount. */
  canDrag: boolean
  /** Place among Steam's best sellers, shown where the drag handle would be. */
  rank?: number
  /** Leave out when games can't be removed, as in the top sales. */
  onRemove?: () => void
}

export function WishlistRow({ game, canDrag, rank, onRemove }: WishlistRowProps) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: game.appId,
  })
  const { insights } = game
  const { currency } = insights
  const lastSale = lastSaleText(game)
  const standing = saleStanding({ discountPercent: game.price?.discountPercent ?? 0, biggerDiscountEndedAt: insights.biggerDiscountEndedAt })

  return (
    <li
      ref={setNodeRef}
      data-reorder-id={game.appId}
      style={{ ...rarityStyle(insights.recommendation.verdict), transform: CSS.Transform.toString(transform), transition }}
      className={`${COMPACT_GRID} relative border-l-4 border-l-(--rarity) px-3 py-2 ${isDragging ? 'z-10 bg-ink-800 shadow-xl shadow-black/50' : 'bg-ink-900 hover:bg-ink-800/50'}`}
    >
      {canDrag ? (
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label={`Reorder ${game.name}`}
          className="flex h-8 cursor-grab touch-none items-center justify-center rounded text-ink-600 hover:text-ink-300 active:cursor-grabbing"
        >
          <GripIcon />
        </button>
      ) : rank !== undefined ? (
        <span
          title={`#${rank} best seller on Steam`}
          className={`text-center font-loot text-xs font-bold tabular-nums ${rank <= 3 ? 'text-gold-300' : 'text-ink-400'}`}
        >
          <span className="sr-only">Best seller #</span>
          {rank}
        </span>
      ) : (
        <span />
      )}

      <a href={game.storeUrl} target="_blank" rel="noreferrer" tabIndex={-1} aria-hidden="true">
        {game.headerImageUrl ? (
          <img src={game.headerImageUrl} alt="" className="aspect-[460/215] w-full rounded object-cover" loading="lazy" />
        ) : (
          <div className="aspect-[460/215] w-full rounded bg-ink-800" />
        )}
      </a>

      {/* On wide screens this wrapper disappears and its children become grid columns. */}
      <div className="flex min-w-0 flex-col gap-1 lg:contents">
        <div className="min-w-0">
          <div className="flex min-w-0 items-center gap-1.5">
            <a href={game.storeUrl} target="_blank" rel="noreferrer" className="truncate text-sm font-medium text-ink-100 hover:text-gold-300">
              {game.name}
            </a>
            <BundleChip deal={game.bundleDeal} price={game.price} iconOnly />
            <GamePassTag name={game.name} iconOnly />
            {!game.isFree && <PriceHistoryButton game={game} allTimeLow={insights.allTimeLow} />}
          </div>
          <ReviewScore reviews={game.reviews} short />
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <div className="flex flex-col">
            <PriceTag price={game.price} isFree={game.isFree} />
            {standing && <span className="text-[11px] font-medium text-sky-300">{standing}</span>}
            <CheaperElsewhere game={game} />
            <SaleEnds endsAt={game.saleEndsAt} short />
          </div>
          <span className="lg:hidden">
            <VerdictBadge verdict={insights.recommendation.verdict} reason={insights.recommendation.reason} note={lastSale} />
          </span>
        </div>

        <p className="text-xs tabular-nums text-ink-500 lg:hidden">
          Best ever: {lowText(insights.allTimeLow)}{insights.allTimeLow && ` (${formatDate(insights.allTimeLow.seenAt)})`}
        </p>

        <BestEverCell low={insights.allTimeLow} currency={currency} />

        <span className="hidden lg:block">
          <VerdictBadge verdict={insights.recommendation.verdict} reason={insights.recommendation.reason} note={lastSale} />
        </span>
      </div>

      {onRemove ? (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${game.name} from wishlist`}
          className="rounded p-1 text-ink-600 hover:bg-ink-800 hover:text-rose-300"
        >
          <XIcon />
        </button>
      ) : (
        <span />
      )}
    </li>
  )
}
