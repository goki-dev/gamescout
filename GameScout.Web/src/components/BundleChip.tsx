import type { BundleDeal, Price } from '../api/types'
import { formatCountdown, formatMoney } from '../lib/format'
import { BoxIcon } from './icons'
import { Tooltip } from './Tooltip'

interface BundleChipProps {
  deal: BundleDeal | null
  /** The game's own price, so the chip stays hidden when the standalone sale is already as good. */
  price: Price | null
  /** Icon only, for the compact view. */
  iconOnly?: boolean
}

/** Small violet hint that the game is cheaper as part of a Steam bundle. Links to the bundle. */
export function BundleChip({ deal, price, iconOnly = false }: BundleChipProps) {
  if (!deal || deal.discountPercent <= (price?.discountPercent ?? 0)) return null

  const others = deal.otherDealCount
  const bundleEnds = deal.endsAt ? formatCountdown(deal.endsAt) : null

  return (
    <Tooltip
      focusable={false}
      content={
        <>
          <span className="font-semibold">On sale in a bundle</span>
          <span className="mt-0.5 block text-slate-300">{deal.name}</span>
          <span className="block text-slate-300">
            {formatMoney(deal.priceCents, deal.currency)} ({deal.discountPercent}% off)
          </span>
          {bundleEnds && (
            <span className={`block ${bundleEnds.urgent ? 'text-amber-300' : 'text-slate-400'}`}>
              Bundle sale ends {bundleEnds.text.startsWith('in ') ? bundleEnds.text : `on ${bundleEnds.text}`}
            </span>
          )}
          {others > 0 && (
            <span className="mt-0.5 block text-slate-400">
              +{others} more bundle{others === 1 ? '' : 's'} on sale
            </span>
          )}
          <span className="mt-1 block text-[11px] text-slate-500">Click to view on Steam</span>
        </>
      }
    >
      <a
        href={deal.url}
        target="_blank"
        rel="noreferrer"
        aria-label={`On sale in a bundle: ${deal.name}, ${deal.discountPercent}% off`}
        className="inline-flex items-center gap-1 rounded bg-violet-500/10 px-1.5 py-0.5 text-[11px] font-medium text-violet-300 ring-1 ring-inset ring-violet-400/25 hover:bg-violet-500/20"
      >
        <BoxIcon className="size-3" />
        {!iconOnly && <span>-{deal.discountPercent}% bundle</span>}
      </a>
    </Tooltip>
  )
}
