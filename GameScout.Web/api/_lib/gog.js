import { fetchJson } from './http.js'

/** Tags of games GameScout doesn't list. */
const ADULT_TAGS = new Set(['nsfw', 'hentai', 'sexual-content', 'nudity'])

/**
 * Games GOG gives away to keep: 100% off in its public catalog, at no cost. Games that are always free aren't
 * discounted, so they're left out. GOG doesn't give the giveaway's end date.
 */
export async function getGogGiveaways(/** @type {string} */ country) {
  const params = new URLSearchParams({
    limit: '48',
    price: 'between:0,0',
    discounted: 'eq:true',
    productType: 'in:game,pack',
    countryCode: country,
    locale: 'en-US',
    // GOG answers in US dollars for any country; only the crossed-out price uses it.
    currencyCode: 'USD',
  })
  const data = await fetchJson(`https://catalog.gog.com/v1/catalog?${params}`, 'GOG')
  return (/** @type {any[]} */ (data?.products ?? []))
    .filter((product) => {
      const price = product.price ?? {}
      const isGiveaway = Number(price.finalMoney?.amount) === 0 && Number(price.baseMoney?.amount) > 0
      const isAdult = (product.tags ?? []).some((/** @type {any} */ tag) => ADULT_TAGS.has(tag.slug))
      return isGiveaway && !isAdult
    })
    .map((product) => ({
      id: `gog-${product.id}`,
      store: 'gog',
      appId: null,
      name: product.title ?? 'GOG game',
      imageUrl: typeof product.coverHorizontal === 'string' ? product.coverHorizontal : null,
      url: typeof product.storeLink === 'string' ? product.storeLink : 'https://www.gog.com/',
      regularPriceText: product.price?.base ?? null,
      startsAt: null,
      endsAt: null,
      isMystery: false,
      reviews: null,
    }))
}
