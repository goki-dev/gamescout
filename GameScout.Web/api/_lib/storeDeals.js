// Stores compared with Steam, by ITAD shop id. Steam's own price comes from the same ITAD request.
export const STORES = new Map([
  [35, 'GOG'],
  [16, 'Epic Games Store'],
  [36, 'Green Man Gaming'],
  [6, 'Fanatical'],
])

/** The app uses value × 100 for every currency, as Steam does. */
const cents = (/** @type {{ amount: number }} */ money) => Math.round(money.amount * 100)

/**
 * One store's current price for a game, from an ITAD deal. `drm` says what the copy runs on (Steam, DRM-free…), so a
 * Steam key from Fanatical isn't mistaken for a GOG copy. `url` is ITAD's link to the store's page.
 */
export function toStoreDeal(/** @type {any} */ deal) {
  return {
    store: STORES.get(deal.shop?.id) ?? deal.shop?.name ?? 'Store',
    priceCents: cents(deal.price),
    regularCents: cents(deal.regular ?? deal.price),
    currency: deal.price.currency,
    discountPercent: deal.cut ?? 0,
    endsAt: deal.expiry && !Number.isNaN(Date.parse(deal.expiry)) ? new Date(deal.expiry).toISOString() : null,
    drm: (/** @type {any[]} */ (deal.drm ?? [])).map((d) => d?.name).filter((name) => typeof name === 'string'),
    url: typeof deal.url === 'string' && deal.url.startsWith('https://') ? deal.url : null,
  }
}

/**
 * The other stores' deals for one game: those in Steam's currency first, cheapest first, since only those compare
 * with Steam's price; then the rest. Deals with no price are left out.
 */
export function otherStoreDeals(/** @type {any[]} */ deals, /** @type {string | null} */ steamCurrency) {
  const foreign = (/** @type {{ currency: string }} */ deal) => (deal.currency === steamCurrency ? 0 : 1)
  return deals
    .filter((deal) => STORES.has(deal.shop?.id) && typeof deal.price?.amount === 'number')
    .map(toStoreDeal)
    .sort((a, b) => foreign(a) - foreign(b) || a.priceCents - b.priceCents)
}
