/** Puts Steam's details and ITAD's prices for one game together, as the browser gets it. No network requests. */

/** For a game Steam didn't return. */
const NO_ITEM = {
  name: null,
  isFree: false,
  headerImageUrl: null,
  posterImageUrl: null,
  heroImageUrl: null,
  isComingSoon: false,
  releaseDate: null,
  reviews: null,
  saleEndsAt: null,
  bundleDeal: null,
  tagIds: [],
}

/** For a game ITAD doesn't know. */
const NO_PRICES = { itadId: null, price: null, expiry: null, storeDeals: [] }

/**
 * @param {number} appId
 * @param {any} item From toStoreItem; undefined when Steam returned nothing.
 * @param {any} prices From getPrices; undefined when ITAD doesn't know the game.
 * @param {string} fetchedAt
 */
export function toGame(appId, item, prices, fetchedAt) {
  const { name, saleEndsAt, ...details } = item ?? NO_ITEM
  const { itadId, price: listed, expiry, storeDeals } = prices ?? NO_PRICES
  // ITAD lists some free games at a regular price of 0. A paid game that's 100% off keeps its price.
  const isFree = details.isFree || listed?.initialCents === 0
  const price = listed?.initialCents === 0 ? null : listed
  return {
    appId,
    name: name ?? `App ${appId}`,
    ...details,
    isFree,
    itadId,
    price,
    saleEndsAt: price && price.discountPercent > 0 ? (saleEndsAt ?? expiry) : null,
    storeUrl: `https://store.steampowered.com/app/${appId}/`,
    storeDeals,
    fetchedAt,
  }
}
