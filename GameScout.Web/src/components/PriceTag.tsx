import type { Price } from '../api/types'
import { formatMoney } from '../lib/format'

interface PriceTagProps {
  price: Price | null
  isFree?: boolean
  size?: 'sm' | 'lg'
}

export function PriceTag({ price, isFree = false, size = 'sm' }: PriceTagProps) {
  if (!price) {
    return <span className="text-sm text-slate-400">{isFree ? 'Free to play' : 'No price'}</span>
  }

  const onSale = price.discountPercent > 0
  const finalClass = size === 'lg' ? 'text-lg font-semibold leading-tight' : 'text-sm font-medium'

  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      {onSale && (
        <>
          <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-xs font-semibold text-emerald-300">
            -{price.discountPercent}%
          </span>
          <span className="text-xs text-slate-500 line-through">{formatMoney(price.initialCents, price.currency)}</span>
        </>
      )}
      <span className={`${finalClass} ${onSale ? 'text-emerald-300' : 'text-slate-100'}`}>
        {formatMoney(price.finalCents, price.currency)}
      </span>
    </span>
  )
}
