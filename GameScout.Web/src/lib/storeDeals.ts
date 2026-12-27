import type { Price, StoreDeal } from '../api/types'

/**
 * The cheapest other store that beats Steam's current price, or null. Only stores in Steam's currency count: another
 * currency can't be compared fairly.
 */
export function cheaperElsewhere(price: Price | null, deals: StoreDeal[] | undefined): StoreDeal | null {
  if (!price || !deals) return null
  const cheaper = deals.filter((deal) => deal.currency === price.currency && deal.priceCents < price.finalCents)
  return cheaper.reduce<StoreDeal | null>((best, deal) => (!best || deal.priceCents < best.priceCents ? deal : best), null)
}

/** What you'd get from a store, so a Steam key isn't mistaken for a GOG copy. */
export function copyType(deal: Pick<StoreDeal, 'store' | 'drm'>): string {
  if (deal.drm.includes('Steam')) return 'Steam key'
  if (deal.store === 'GOG' && deal.drm.length === 0) return 'DRM-free on GOG'
  if (deal.store === 'Epic Games Store') return 'On Epic Games'
  return deal.drm.length > 0 ? deal.drm.join(', ') : 'From the store'
}
