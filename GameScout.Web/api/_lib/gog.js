import { isAdult, toGogLoot } from './gogItems.js'
import { fetchJson } from './http.js'

/**
 * Games GOG gives away to keep as a 100% discount in its public catalog. Games that are always free aren't
 * discounted, so they're left out. The catalog doesn't give the giveaway's end date. GOG's homepage giveaways keep
 * their price in the catalog, so `gogHomepage.js` finds those.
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
      return isGiveaway && !isAdult(product)
    })
    .map((product) => toGogLoot(product, null))
}
