import { discountEnd, GAME, imageUrl, reviewSummary } from './steamItems.js'
import { getItems, searchAppIds } from './steamStore.js'

/** Paid games that are 100% off on Steam right now, with what the free-games row shows. */
export async function getSteamGiveaways(/** @type {string} */ country) {
  const ids = await searchAppIds({ specials: '1', maxprice: 'free', count: '20' }, country)
  if (ids.length === 0) return []
  const items = await getItems(ids, country, { include_assets: true, include_reviews: true })
  return items
    // Only games that are 100% off. Steam also flags some discounted games as "free temporarily" (Train Simulator
    // Classic at 80% off, Dec 2026), so that flag isn't a giveaway.
    .filter((item) => item.type === GAME && item.best_purchase_option?.discount_pct === 100)
    .map((item) => {
      const best = item.best_purchase_option ?? {}
      return {
        id: `steam-${item.appid}`,
        store: 'steam',
        appId: item.appid,
        name: item.name ?? `App ${item.appid}`,
        imageUrl: imageUrl(item.assets, item.assets?.header),
        url: `https://store.steampowered.com/app/${item.appid}/`,
        regularPriceText: best.formatted_original_price ?? null,
        startsAt: null,
        endsAt: discountEnd(best),
        isMystery: false,
        reviews: reviewSummary(item.reviews?.summary_filtered),
      }
    })
}
