import type { Price } from '../api/types'
import { formatMoney } from '../lib/format'

interface PriceTagProps {
  price: Price | null
  isFree?: boolean
  size?: 'sm' | 'md' | 'lg' | 'xl'
}

const PRICE_CLASS = {
  sm: 'text-sm font-semibold',
  md: 'font-display text-xl font-extrabold leading-tight',
  lg: 'font-display text-2xl font-extrabold leading-tight',
  // Scales with the card, which can be narrow in a five-column grid. Needs an @container parent.
  xl: 'font-display text-[clamp(1.75rem,14cqi,3rem)] font-extrabold leading-tight',
}

/** The discount chip takes the game's rarity color when shown inside a card or row. */
export function PriceTag({ price, isFree = false, size = 'sm' }: PriceTagProps) {
  if (!price) {
    return <span className="text-sm text-ink-400">{isFree ? 'Free to play' : 'No price'}</span>
  }

  const onSale = price.discountPercent > 0

  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-2 tabular-nums">
      <span className={`price-now text-ink-100 ${PRICE_CLASS[size]}`}>{formatMoney(price.finalCents, price.currency)}</span>
      {onSale && (
        <>
          <span className={`text-ink-500 line-through ${size === 'sm' || size === 'md' ? 'text-xs' : 'text-sm'}`}>
            {formatMoney(price.initialCents, price.currency)}
          </span>
          <span
            className={`rounded font-display font-bold text-ink-950 bg-[color-mix(in_srgb,var(--rarity,var(--color-ink-300))_80%,white)] ${
              size === 'sm' ? 'px-1.5 text-xs' : size === 'md' ? 'px-1.5 py-0.5 text-xs' : size === 'lg' ? 'px-2 py-0.5 text-sm' : 'px-2.5 py-0.5 text-xl'
            }`}
          >
            -{price.discountPercent}%
          </span>
        </>
      )}
    </span>
  )
}
