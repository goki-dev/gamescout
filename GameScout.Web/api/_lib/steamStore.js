import { fetchJson } from './http.js'
import { SEARCHABLE_TYPES, toStoreItem } from './steamItems.js'

/** Steam's most-voted tags per game, enough to find what a wishlist has in common. */
const TAGS_PER_GAME = 8
/** Enough for the first 14 and four more loads of 10. Prices and histories load only as visitors ask for more. */
const TOP_SALES = 54

/** Raw store data for many apps in one call. */
export async function getItems(
  /** @type {number[]} */ appIds,
  /** @type {string} */ country,
  /** @type {Record<string, boolean | number>} */ dataRequest = {},
) {
  const input = JSON.stringify({
    ids: appIds.map((appid) => ({ appid })),
    context: { language: 'english', country_code: country },
    data_request: dataRequest,
  })
  const data = await fetchJson(
    `https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?input_json=${encodeURIComponent(input)}`,
    'Steam',
  )
  return /** @type {any[]} */ (data?.response?.store_items ?? [])
}

/**
 * App ids from Steam's store search, games only (no DLC or soundtracks), in Steam's order. The results have no ids,
 * but each image's address contains one. Steam leaves out adult-only games by default.
 */
export async function searchAppIds(/** @type {Record<string, string>} */ filters, /** @type {string} */ country) {
  const params = new URLSearchParams({ ...filters, category1: '998', json: '1', l: 'english', cc: country })
  const data = await fetchJson(`https://store.steampowered.com/search/results/?${params}`, 'Steam')
  const ids = (data?.items ?? []).flatMap((/** @type {any} */ item) => {
    const id = /\/steam\/apps\/(\d+)\//.exec(item.logo ?? '')?.[1]
    return id ? [Number(id)] : []
  })
  return [...new Set(ids)]
}

/** Discounted games, best sellers first. */
export async function getTopSales(/** @type {string} */ country) {
  // Asks for more than shown: some results are packages, which have no app id.
  const ids = await searchAppIds({ specials: '1', filter: 'topsellers', count: '80' }, country)
  return ids.slice(0, TOP_SALES)
}

/** Names, images, release dates, review scores and bundle deals. */
export async function getStoreItems(/** @type {number[]} */ appIds, /** @type {string} */ country) {
  const items = await getItems(appIds, country, {
    include_assets: true,
    include_release: true,
    include_reviews: true,
    include_all_purchase_options: true,
    // For suggestions: each game's most-voted tags, at no extra cost.
    include_tag_count: TAGS_PER_GAME,
  })
  return new Map(items.map((item) => [item.appid ?? item.id, toStoreItem(item)]))
}

/** App ids of games and software whose titles match, best match first. Leaves out DLC, soundtracks and videos. */
export async function searchStore(/** @type {string} */ term, /** @type {string} */ country) {
  const params = new URLSearchParams({ term, l: 'english', cc: country })
  const data = await fetchJson(`https://store.steampowered.com/api/storesearch/?${params}`, 'Steam')
  const appIds = /** @type {any[]} */ (data?.items ?? []).filter((item) => item.type === 'app').map((item) => Number(item.id))
  if (appIds.length === 0) return []
  // The search doesn't say what kind of app each one is, but the store data does.
  const items = await getItems(appIds, country)
  const found = new Set(items.filter((item) => SEARCHABLE_TYPES.has(item.type)).map((item) => item.appid ?? item.id))
  return appIds.filter((id) => found.has(id))
}
