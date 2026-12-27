import type { StoreGame } from '../api/types'
import { formatDate, formatMoney } from '../lib/format'
import { cheaperElsewhere, copyType } from '../lib/storeDeals'
import { ExternalLinkIcon } from './icons'

interface StorePricesProps {
  game: Pick<StoreGame, 'price' | 'storeDeals' | 'storeUrl'>
}

interface Row {
  store: string
  copy: string
  priceCents: number
  regularCents: number
  currency: string
  discountPercent: number
  endsAt: string | null
  url: string | null
}

/** Today's price on Steam and the other stores, side by side. The cheapest in Steam's currency is marked. */
export function StorePrices({ game }: StorePricesProps) {
  const deals = game.storeDeals ?? []
  if (!game.price && deals.length === 0) return null

  const steam: Row[] = game.price
    ? [
        {
          store: 'Steam',
          copy: 'On Steam',
          priceCents: game.price.finalCents,
          regularCents: game.price.initialCents,
          currency: game.price.currency,
          discountPercent: game.price.discountPercent,
          endsAt: null,
          url: game.storeUrl,
        },
      ]
    : []
  const rows: Row[] = [...steam, ...deals.map((deal) => ({ ...deal, copy: copyType(deal) }))]
  const cheapest = cheaperElsewhere(game.price, deals)

  return (
    <section aria-labelledby="store-prices" className="mt-4">
      <h3 id="store-prices" className="mb-2 text-sm font-semibold text-ink-200">
        Price today in other stores
      </h3>
      {deals.length === 0 && <p className="mb-2 text-xs text-ink-500">GOG, Epic, Green Man Gaming and Fanatical don't sell this game.</p>}
      <table className="w-full text-sm">
        <thead className="sr-only">
          <tr>
            <th>Store</th>
            <th>Price</th>
            <th>Link</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-ink-800">
          {rows.map((row) => {
            const isCheapest = cheapest !== null && row.store === cheapest.store
            return (
              <tr key={row.store}>
                <td className="py-2 pr-3">
                  <span className={`font-medium ${isCheapest ? 'text-emerald-300' : 'text-ink-100'}`}>{row.store}</span>
                  <span className="block text-xs text-ink-500">
                    {row.copy}
                    {row.endsAt && `, sale ends ${formatDate(row.endsAt)}`}
                  </span>
                </td>
                <td className="py-2 pr-3 text-right tabular-nums">
                  <span className={`font-semibold ${isCheapest ? 'text-emerald-300' : 'text-ink-100'}`}>
                    {formatMoney(row.priceCents, row.currency)}
                  </span>
                  {row.discountPercent > 0 && (
                    <span className="block text-xs text-ink-500">
                      <span className="line-through">{formatMoney(row.regularCents, row.currency)}</span> -{row.discountPercent}%
                    </span>
                  )}
                </td>
                <td className="w-8 py-2 text-right">
                  {row.url && (
                    <a
                      href={row.url}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Open ${row.store}`}
                      title={`Open ${row.store}`}
                      className="inline-grid size-7 place-items-center rounded-md text-ink-400 hover:bg-white/5 hover:text-gold-300"
                    >
                      <ExternalLinkIcon className="size-4" />
                    </a>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      {deals.some((deal) => deal.currency !== game.price?.currency) && (
        <p className="mt-2 text-xs text-ink-500">Prices in another currency aren't compared with Steam's.</p>
      )}
    </section>
  )
}
