import { fetchJson } from './http.js'

// Epic's weekly free games. The store's own page uses this address; it needs no key but isn't documented.

/** Free now, or coming up next. Games Epic only discounts, rather than giving away, are left out. */
export async function getEpicGiveaways(/** @type {string} */ country, now = Date.now()) {
  const params = new URLSearchParams({ locale: 'en-US', country, allowCountries: country })
  const data = await fetchJson(`https://store-site-backend-static.ak.epicgames.com/freeGamesPromotions?${params}`, 'Epic')
  const elements = /** @type {any[]} */ (data?.data?.Catalog?.searchStore?.elements ?? [])
  return elements.flatMap((element) => {
    const offer = freeOffer(element.promotions, now)
    if (!offer) return []
    const isMystery = /^mystery game/i.test(element.title ?? '')
    const images = /** @type {any[]} */ (element.keyImages ?? [])
    const image = ['OfferImageWide', 'DieselStoreFrontWide', 'Thumbnail'].map((type) => images.find((i) => i.type === type)).find(Boolean)
    const slug = pageSlug(element)
    const price = element.price?.totalPrice
    return [
      {
        id: `epic-${element.id}`,
        store: 'epic',
        appId: null,
        name: isMystery ? 'Mystery game' : (element.title ?? 'Free game'),
        imageUrl: isMystery ? null : (image?.url ?? null),
        url: slug && !isMystery ? `https://store.epicgames.com/p/${slug}` : 'https://store.epicgames.com/free-games',
        regularPriceText: price?.originalPrice > 0 ? price.fmtPrice?.originalPrice ?? null : null,
        startsAt: offer.startsAt,
        endsAt: offer.endsAt,
        isMystery,
        reviews: null,
      },
    ]
  })
}

/** Epic marks a giveaway as a 0% "discount setting", meaning the price becomes 0. */
function freeOffer(/** @type {any} */ promotions, /** @type {number} */ now) {
  const offers = [...(promotions?.promotionalOffers ?? []), ...(promotions?.upcomingPromotionalOffers ?? [])]
    .flatMap((group) => group.promotionalOffers ?? [])
    .filter((o) => o.discountSetting?.discountPercentage === 0 && Date.parse(o.endDate) > now)
    .sort((a, b) => Date.parse(a.startDate) - Date.parse(b.startDate))
  const offer = offers[0]
  if (!offer) return null
  const startsAt = Date.parse(offer.startDate)
  return { startsAt: startsAt > now ? new Date(startsAt).toISOString() : null, endsAt: new Date(offer.endDate).toISOString() }
}

function pageSlug(/** @type {any} */ element) {
  const mapped = [...(element.catalogNs?.mappings ?? []), ...(element.offerMappings ?? [])].find((m) => m.pageSlug)
  if (mapped) return mapped.pageSlug
  const slug = element.productSlug
  return slug && slug !== '[]' ? slug.replace(/\/home$/, '') : null
}
