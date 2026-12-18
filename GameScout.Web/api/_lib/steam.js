import { fetchJson, fetchText, HttpError } from './http.js'

const IMAGE_BASE = 'https://shared.akamai.steamstatic.com/store_item_assets/'

/** A user's public wishlist. Steam sends the same empty answer for private and empty wishlists. */
export async function getWishlist(/** @type {string} */ steamId) {
  const data = await fetchJson(`https://api.steampowered.com/IWishlistService/GetWishlist/v1/?steamid=${steamId}`, 'Steam')
  return (data?.response?.items ?? []).map((/** @type {any} */ item) => ({
    appId: item.appid,
    /** 1 is the top of the list; 0 means the user never ranked it. */
    priority: item.priority ?? 0,
    addedAt: new Date((item.date_added ?? 0) * 1000).toISOString(),
  }))
}

/**
 * A user's name and avatar from their profile's XML page, which needs no API key. The page also has personal
 * details such as location, so return only what the site shows.
 */
export async function getProfile(/** @type {string} */ steamId) {
  const xml = await fetchText(`https://steamcommunity.com/profiles/${steamId}/?xml=1`, 'Steam')
  const value = (/** @type {string} */ tag) =>
    new RegExp(`<${tag}>\\s*<!\\[CDATA\\[([\\s\\S]*?)\\]\\]>`).exec(xml)?.[1].trim()
  const name = value('steamID')
  // Unknown accounts get an ordinary web page instead of XML.
  if (!name) throw new HttpError(404, "Steam didn't return a profile for that ID.")
  const avatarUrl = value('avatarMedium') ?? ''
  return { name, avatarUrl: avatarUrl.startsWith('https://') ? avatarUrl : null }
}

/** Must not exceed MAX_GAMES in api/games.js, so one request covers their prices. */
const TOP_SALES = 50

/** Steam's store search, limited to discounted games, sorted by sales. Leaves out adult-only games by default. */
export async function getTopSales(/** @type {string} */ country) {
  const params = new URLSearchParams({
    specials: '1',
    filter: 'topsellers',
    category1: '998', // Games only, no DLC or soundtracks.
    json: '1',
    l: 'english',
    cc: country,
    count: '75', // Some results are packages, which are skipped below.
  })
  const data = await fetchJson(`https://store.steampowered.com/search/results/?${params}`, 'Steam')
  // The results have no ids, but each image's address contains one.
  const ids = (data?.items ?? []).flatMap((/** @type {any} */ item) => {
    const id = /\/steam\/apps\/(\d+)\//.exec(item.logo ?? '')?.[1]
    return id ? [Number(id)] : []
  })
  return [...new Set(ids)].slice(0, TOP_SALES)
}

/** Raw store data for many apps in one call. */
async function getItems(/** @type {number[]} */ appIds, /** @type {string} */ country, /** @type {Record<string, unknown>} */ dataRequest) {
  const input = JSON.stringify({
    ids: appIds.map((appid) => ({ appid })),
    context: { language: 'english', country_code: country },
    data_request: { include_assets: true, ...dataRequest },
  })
  const data = await fetchJson(
    `https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?input_json=${encodeURIComponent(input)}`,
    'Steam',
  )
  return /** @type {any[]} */ (data?.response?.store_items ?? [])
}

/** Names, images, release dates and bundle deals. */
export async function getStoreItems(/** @type {number[]} */ appIds, /** @type {string} */ country) {
  const items = await getItems(appIds, country, { include_release: true, include_all_purchase_options: true })
  return new Map(items.map((item) => [item.appid ?? item.id, toStoreItem(item)]))
}

/** Store tags that name a genre. Others describe a mood or feature, such as "Story Rich" or "Singleplayer". */
const GENRES = new Map([
  [9, 'Strategy'],
  [19, 'Action'],
  [21, 'Adventure'],
  [122, 'RPG'],
  [128, 'Massively Multiplayer'],
  [597, 'Casual'],
  [599, 'Simulation'],
  [699, 'Racing'],
  [701, 'Sports'],
  [1625, 'Platformer'],
  [1628, 'Metroidvania'],
  [1645, 'Tower Defense'],
  [1646, 'Hack and Slash'],
  [1662, 'Survival'],
  [1663, 'FPS'],
  [1664, 'Puzzle'],
  [1666, 'Card Game'],
  [1667, 'Horror'],
  [1676, 'RTS'],
  [1695, 'Open World'],
  [1708, 'Tactical'],
  [1716, 'Roguelike'],
  [1741, 'Turn-Based Strategy'],
  [1743, 'Fighting'],
  [1754, 'MMORPG'],
  [1774, 'Shooter'],
  [3799, 'Visual Novel'],
  [3810, 'Sandbox'],
  [3814, 'Third-Person Shooter'],
  [3959, 'Roguelite'],
  [3978, 'Survival Horror'],
  [4106, 'Action-Adventure'],
  [4231, 'Action RPG'],
  [4328, 'City Builder'],
  [4434, 'JRPG'],
  [4474, 'CRPG'],
  [10235, 'Life Sim'],
  [16598, 'Space Sim'],
  [21725, 'Tactical RPG'],
  [29482, 'Souls-like'],
  [42804, 'Action Roguelike'],
  [87918, 'Farming Sim'],
  [176981, 'Battle Royale'],
  [353880, 'Looter Shooter'],
  [1199779, 'Extraction Shooter'],
])

/** Wide artwork, up to 3 genres and a short description. */
export async function getStoreDetails(/** @type {number[]} */ appIds, /** @type {string} */ country) {
  const items = await getItems(appIds, country, { include_basic_info: true, include_tag_count: 20 })
  return items.map((item) => ({
    appId: item.appid ?? item.id,
    description: item.basic_info?.short_description ?? '',
    // Steam lists the most-used tags first.
    genres: (item.tags ?? []).flatMap((/** @type {any} */ tag) => GENRES.get(tag.tagid) ?? []).slice(0, 3),
    heroImageUrl: imageUrl(item.assets, item.assets?.library_hero),
  }))
}

export async function searchStore(/** @type {string} */ term, /** @type {string} */ country) {
  const params = new URLSearchParams({ term, l: 'english', cc: country })
  const data = await fetchJson(`https://store.steampowered.com/api/storesearch/?${params}`, 'Steam')
  return (data?.items ?? [])
    .filter((/** @type {any} */ item) => item.type === 'app')
    .map((/** @type {any} */ { id, name, tiny_image, price }) => ({
      appId: id,
      name,
      imageUrl: tiny_image ?? null,
      price: price
        ? {
            currency: price.currency,
            finalCents: price.final,
            initialCents: price.initial,
            discountPercent: price.initial > price.final ? Math.round((1 - price.final / price.initial) * 100) : 0,
          }
        : null,
    }))
}

function toStoreItem(/** @type {any} */ item) {
  const { assets, release, best_purchase_option: best } = item
  return {
    name: item.name ?? null,
    isFree: item.is_free === true,
    headerImageUrl: imageUrl(assets, assets?.header),
    posterImageUrl: imageUrl(assets, assets?.library_capsule),
    isComingSoon: release?.is_coming_soon === true,
    releaseDate: releaseText(release),
    saleEndsAt: best?.discount_pct > 0 ? discountEnd(best) : null,
    bundleDeal: bestBundle(item.purchase_options ?? []),
  }
}

function imageUrl(/** @type {any} */ assets, /** @type {string | undefined} */ file) {
  return assets?.asset_url_format && file ? IMAGE_BASE + assets.asset_url_format.replace('${FILENAME}', file) : null
}

function releaseText(/** @type {any} */ release) {
  if (!release) return null
  if (release.is_coming_soon && release.custom_release_date_message) return release.custom_release_date_message
  if (!release.steam_release_date) return null

  const date = new Date(release.steam_release_date * 1000)
  const format = (/** @type {Intl.DateTimeFormatOptions} */ options) =>
    date.toLocaleDateString('en-US', { timeZone: 'UTC', year: 'numeric', ...options })
  if (release.is_coming_soon) {
    // Steam stores a placeholder day for vague dates, so only show the part the developer announced.
    switch (release.coming_soon_display) {
      case 'date_month':
        return format({ month: 'long' })
      case 'date_quarter':
        return `Q${Math.floor(date.getUTCMonth() / 3) + 1} ${date.getUTCFullYear()}`
      case 'date_year':
        return String(date.getUTCFullYear())
      case 'text_comingsoon':
      case 'text_tba':
        return null
    }
  }
  return format({ month: 'short', day: 'numeric' })
}

function bestBundle(/** @type {any[]} */ options) {
  const deals = options.filter((o) => o.bundleid && o.discount_pct > 0).sort((a, b) => b.discount_pct - a.discount_pct)
  const [best] = deals
  if (!best) return null
  return {
    name: best.purchase_option_name ?? 'Bundle',
    priceText: best.formatted_final_price,
    discountPercent: best.discount_pct,
    otherDealCount: deals.length - 1,
    url: `https://store.steampowered.com/bundle/${best.bundleid}/`,
    endsAt: discountEnd(best),
  }
}

/** Discounts can stack; the price goes up as soon as the first one ends. */
function discountEnd(/** @type {any} */ option) {
  const ends = (option.active_discounts ?? []).map((/** @type {any} */ d) => d.discount_end_date).filter((/** @type {any} */ d) => d > 0)
  return ends.length > 0 ? new Date(Math.min(...ends) * 1000).toISOString() : null
}
