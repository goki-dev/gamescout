import type { Price } from '../api/types'
import { formatMoney } from '../lib/format'

interface PriceStackProps {
  price: Price | null
  isFree: boolean
  large: boolean
}

/** The price for a card's top-right corner: current price, then the regular price and discount under it. */
export function PriceStack({ price, isFree, large }: PriceStackProps) {
  if (!price) return <span className="text-sm text-ink-400">{isFree ? 'Free to play' : 'No price'}</span>

  return (
    <div className="flex flex-col items-end tabular-nums">
      <span className={`price-now font-display font-extrabold leading-tight text-ink-100 ${large ? 'text-4xl' : 'text-2xl'}`}>
        {formatMoney(price.finalCents, price.currency)}
      </span>
      {price.discountPercent > 0 && (
        <span className="mt-0.5 flex items-center gap-1.5">
          <span className="text-sm text-ink-500 line-through">{formatMoney(price.initialCents, price.currency)}</span>
          <span className="rounded bg-[color-mix(in_srgb,var(--rarity,var(--color-ink-300))_80%,white)] px-1.5 py-0.5 font-display text-sm font-bold text-ink-950">
            -{price.discountPercent}%
          </span>
        </span>
      )}
    </div>
  )
}
