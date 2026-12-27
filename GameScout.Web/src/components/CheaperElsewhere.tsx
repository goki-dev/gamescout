import type { StoreGame } from '../api/types'
import { formatMoney } from '../lib/format'
import { cheaperElsewhere, copyType } from '../lib/storeDeals'
import { ExternalLinkIcon } from './icons'

interface CheaperElsewhereProps {
  game: Pick<StoreGame, 'price' | 'storeDeals'>
}

/** A short line when another store sells the game for less than Steam, linking to that store. */
export function CheaperElsewhere({ game }: CheaperElsewhereProps) {
  const deal = cheaperElsewhere(game.price, game.storeDeals)
  if (!deal) return null

  const text = `${formatMoney(deal.priceCents, deal.currency)} on ${deal.store}`
  const title = `${copyType(deal)}${deal.discountPercent > 0 ? `, ${deal.discountPercent}% off` : ''}`
  const className = 'inline-flex items-center gap-1 text-xs font-medium text-emerald-300'
  if (!deal.url) return <span className={className} title={title}>Cheaper: {text}</span>
  return (
    <a href={deal.url} target="_blank" rel="noreferrer" title={title} className={`${className} hover:text-emerald-200 hover:underline`}>
      Cheaper: {text}
      <ExternalLinkIcon className="size-3" />
    </a>
  )
}
