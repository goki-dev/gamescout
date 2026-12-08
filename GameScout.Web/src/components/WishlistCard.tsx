import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { GameDetails } from '../api/types'
import { formatDate } from '../lib/format'
import { ExternalIcon, GripIcon, XIcon } from './icons'
import { BundleChip } from './BundleChip'
import { InsightStats } from './InsightStats'
import { PriceTag } from './PriceTag'
import { SaleEnds } from './SaleEnds'
import { VerdictBadge } from './VerdictBadge'

interface WishlistCardProps {
  game: GameDetails
  /** False while the list is sorted by price or discount. */
  canDrag: boolean
  onRemove: () => void
}

function releaseLabel(game: GameDetails) {
  if (!game.releaseDate) return game.isComingSoon ? 'Coming soon' : null
  return game.isComingSoon ? `Coming ${game.releaseDate}` : `Released ${game.releaseDate}`
}

export function WishlistCard({ game, canDrag, onRemove }: WishlistCardProps) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: game.appId,
  })
  const release = releaseLabel(game)
  const { insights } = game

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`relative flex gap-2.5 rounded-lg border bg-slate-900 p-2.5 ${
        isDragging ? 'z-10 border-teal-400/60 shadow-2xl shadow-black/60' : 'border-slate-800'
      }`}
    >
      {canDrag && (
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label={`Reorder ${game.name}`}
          className="-ml-1 flex w-6 shrink-0 cursor-grab touch-none items-center justify-center rounded text-slate-600 hover:bg-slate-800 hover:text-slate-300 active:cursor-grabbing"
        >
          <GripIcon />
        </button>
      )}

      <div className="flex min-w-0 flex-1 flex-col gap-2 md:flex-row md:gap-3">
        <a href={game.storeUrl} target="_blank" rel="noreferrer" className="shrink-0 self-start">
          {game.headerImageUrl ? (
            <img src={game.headerImageUrl} alt="" className="aspect-[460/215] w-full max-w-48 rounded object-cover md:w-40" loading="lazy" />
          ) : (
            <div className="aspect-[460/215] w-40 rounded bg-slate-800" />
          )}
        </a>

        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
            <div className="min-w-0">
              <a
                href={game.storeUrl}
                target="_blank"
                rel="noreferrer"
                className="group inline-flex max-w-full items-center gap-1.5 font-semibold text-slate-100 hover:text-teal-300"
              >
                <span className="truncate">{game.name}</span>
                <ExternalIcon className="size-3.5 shrink-0 text-slate-500 group-hover:text-teal-300" />
              </a>
              {release && (
                <p className={`text-xs ${game.isComingSoon ? 'text-sky-300' : 'text-slate-500'}`}>{release}</p>
              )}
              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                <PriceTag price={game.price} isFree={game.isFree} size="lg" />
                <BundleChip deal={game.bundleDeal} price={game.price} />
              </div>
              <SaleEnds endsAt={game.saleEndsAt} />
            </div>
            <VerdictBadge verdict={insights.recommendation.verdict} />
          </div>

          <p className="text-[13px] leading-snug text-slate-400">{insights.recommendation.reason}</p>
          <InsightStats insights={insights} />

          {insights.historyStartsAt && (
            <p className="text-[11px] leading-tight text-slate-500">
              Price history since {formatDate(insights.historyStartsAt)}
              {insights.hasLimitedHistory && ' · limited history, lows will get more reliable over time'}
            </p>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${game.name} from wishlist`}
        className="absolute right-2 top-2 rounded p-1 text-slate-600 hover:bg-slate-800 hover:text-rose-300 sm:static sm:self-start"
      >
        <XIcon />
      </button>
    </li>
  )
}
