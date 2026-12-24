import { countryOf, handler, HttpError } from './_lib/http.js'
import { getPrices } from './_lib/itad.js'
import { getStoreItems } from './_lib/steamStore.js'

const MAX_GAMES = 50

/** GET /api/games?appids=1145350,570 → names, images and review scores from Steam, current prices from ITAD. */
export const GET = handler(async (query, request) => {
  const raw = (query.get('appids') ?? '').split(',')
  const appIds = [...new Set(raw.map(Number))]
  if (raw.length > MAX_GAMES || !raw.every((id) => /^[1-9]\d{0,9}$/.test(id))) {
    throw new HttpError(400, `appids must be 1 to ${MAX_GAMES} Steam app ids.`)
  }

  const country = countryOf(request)
  const [items, prices] = await Promise.all([getStoreItems(appIds, country), getPrices(appIds, country)])
  const fetchedAt = new Date().toISOString()

  return appIds.map((appId) => {
    const { name, saleEndsAt, ...item } = items.get(appId) ?? {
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
    const { itadId, price: listed, expiry } = prices.get(appId) ?? { itadId: null, price: null, expiry: null }
    // ITAD lists some free games at a regular price of 0. A paid game that's 100% off keeps its price.
    const isFree = item.isFree || listed?.initialCents === 0
    const price = listed?.initialCents === 0 ? null : listed
    return {
      appId,
      name: name ?? `App ${appId}`,
      ...item,
      isFree,
      itadId,
      price,
      saleEndsAt: price && price.discountPercent > 0 ? (saleEndsAt ?? expiry) : null,
      storeUrl: `https://store.steampowered.com/app/${appId}/`,
      fetchedAt,
    }
  })
})
