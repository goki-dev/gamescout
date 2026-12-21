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

/** Kept short so the first page loads quickly for visitors without a Steam ID. */
const TOP_SALES = 20

/** Steam's store search, limited to discounted games, sorted by sales. Leaves out adult-only games by default. */
export async function getTopSales(/** @type {string} */ country) {
  const params = new URLSearchParams({
    specials: '1',
    filter: 'topsellers',
    category1: '998', // Games only, no DLC or soundtracks.
    json: '1',
    l: 'english',
    cc: country,
    count: '40', // Some results are packages, which are skipped below.
  })
  const data = await fetchJson(`https://store.steampowered.com/search/results/?${params}`, 'Steam')
  // The results have no ids, but each image's address contains one.
  const ids = (data?.items ?? []).flatMap((/** @type {any} */ item) => {
    const id = /\/steam\/apps\/(\d+)\//.exec(item.logo ?? '')?.[1]
    return id ? [Number(id)] : []
  })
  return [...new Set(ids)].slice(0, TOP_SALES)
}

/** Steam's app type for games. DLC is 4, for example. */
const GAME = 0
/** Steam's most-voted tags per game, enough to find what a wishlist has in common. */
const TAGS_PER_GAME = 8

/** Raw store data for many apps in one call. */
async function getItems(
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

/** App ids of games whose titles match, best match first. Leaves out DLC, soundtracks and software. */
export async function searchStore(/** @type {string} */ term, /** @type {string} */ country) {
  const params = new URLSearchParams({ term, l: 'english', cc: country })
  const data = await fetchJson(`https://store.steampowered.com/api/storesearch/?${params}`, 'Steam')
  const appIds = /** @type {any[]} */ (data?.items ?? []).filter((item) => item.type === 'app').map((item) => Number(item.id))
  if (appIds.length === 0) return []
  // The search doesn't say what kind of app each one is, but the store data does.
  const items = await getItems(appIds, country)
  const games = new Set(items.filter((item) => item.type === GAME).map((item) => item.appid ?? item.id))
  return appIds.filter((id) => games.has(id))
}

function toStoreItem(/** @type {any} */ item) {
  const { assets, release, best_purchase_option: best } = item
  return {
    name: item.name ?? null,
    isFree: item.is_free === true,
    headerImageUrl: imageUrl(assets, assets?.header),
    posterImageUrl: imageUrl(assets, assets?.library_capsule),
    heroImageUrl: imageUrl(assets, assets?.library_hero),
    isComingSoon: release?.is_coming_soon === true,
    releaseDate: releaseText(release),
    reviews: reviewSummary(item.reviews?.summary_filtered),
    saleEndsAt: best?.discount_pct > 0 ? discountEnd(best) : null,
    bundleDeal: bestBundle(item.purchase_options ?? []),
    tagIds: (/** @type {any[]} */ (item.tags ?? [])).map((tag) => tag.tagid).filter(Number.isInteger),
  }
}

/** Reviews in all languages, without the ones Steam considers off-topic. */
function reviewSummary(/** @type {any} */ summary) {
  if (!summary?.review_count) return null
  return {
    score: summary.review_score ?? 0,
    label: summary.review_score_label ?? '',
    percentPositive: summary.percent_positive ?? 0,
    count: summary.review_count,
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

/** Steam's rule for custom profile addresses (steamcommunity.com/id/<name>), a little looser on length. */
export const PROFILE_NAME = /^[A-Za-z0-9_-]{2,32}$/

/** The Steam ID behind a custom profile address, from the same XML page as the profile. Needs no API key. */
export async function resolveProfileName(/** @type {string} */ name) {
  if (!PROFILE_NAME.test(name)) throw new HttpError(400, "That isn't a valid Steam profile name.")
  const xml = await fetchText(`https://steamcommunity.com/id/${name}/?xml=1`, 'Steam')
  const steamId = /<steamID64>\s*(\d{17})\s*<\/steamID64>/.exec(xml)?.[1]
  if (!steamId) throw new HttpError(404, `No Steam profile is at steamcommunity.com/id/${name}.`)
  return steamId
}

/** Paid games that are 100% off on Steam right now, with what the free-games row shows. */
export async function getSteamGiveaways(/** @type {string} */ country) {
  const params = new URLSearchParams({
    specials: '1',
    maxprice: 'free',
    category1: '998', // Games only, no DLC.
    json: '1',
    l: 'english',
    cc: country,
    count: '20',
  })
  const data = await fetchJson(`https://store.steampowered.com/search/results/?${params}`, 'Steam')
  const ids = [
    ...new Set(
      (data?.items ?? []).flatMap((/** @type {any} */ item) => {
        const id = /\/steam\/apps\/(\d+)\//.exec(item.logo ?? '')?.[1]
        return id ? [Number(id)] : []
      }),
    ),
  ]
  if (ids.length === 0) return []
  const items = await getItems(ids, country, { include_assets: true, include_reviews: true })
  return items
    // Steam flags a giveaway on the game itself; its paid edition can still show a smaller discount.
    .filter((item) => item.type === GAME && (item.is_free_temporarily === true || item.best_purchase_option?.discount_pct === 100))
    .map((item) => {
      const best = item.best_purchase_option ?? {}
      const isFullyDiscounted = best.discount_pct === 100
      return {
        id: `steam-${item.appid}`,
        store: 'steam',
        appId: item.appid,
        name: item.name ?? `App ${item.appid}`,
        imageUrl: imageUrl(item.assets, item.assets?.header),
        url: `https://store.steampowered.com/app/${item.appid}/`,
        regularPriceText: best.formatted_original_price ?? best.formatted_final_price ?? null,
        startsAt: null,
        // For a flagged giveaway, the discount's end date belongs to the paid edition, not the free offer.
        endsAt: isFullyDiscounted ? discountEnd(best) : null,
        isMystery: false,
        reviews: reviewSummary(item.reviews?.summary_filtered),
      }
    })
}

/** Store search results as app ids. The results have no ids, but each image's address contains one. */
async function searchAppIds(/** @type {Record<string, string>} */ filters, /** @type {string} */ country) {
  const params = new URLSearchParams({ ...filters, category1: '998', json: '1', l: 'english', cc: country })
  const data = await fetchJson(`https://store.steampowered.com/search/results/?${params}`, 'Steam')
  const ids = (data?.items ?? []).flatMap((/** @type {any} */ item) => {
    const id = /\/steam\/apps\/(\d+)\//.exec(item.logo ?? '')?.[1]
    return id ? [Number(id)] : []
  })
  return [...new Set(ids)]
}

/** Steam's tag names by id, in English. One small public list. */
export async function getTagNames() {
  const data = await fetchJson('https://store.steampowered.com/tagdata/populartags/english', 'Steam')
  return new Map((Array.isArray(data) ? data : []).map((/** @type {any} */ tag) => [tag.tagid, String(tag.name ?? '').trim()]))
}

/** Steam's content descriptors for adult-only sexual content and frequent nudity. */
const ADULT_DESCRIPTORS = [3, 4]
/** Very Positive or better, so suggestions are worth a look. Upcoming games have no reviews yet. */
const MIN_REVIEW_SCORE = 8
const MAX_RELEASED = 20
const MAX_UPCOMING = 8

/** Well-reviewed best sellers with a tag, then popular upcoming games with it. Steam only; no ITAD requests. */
export async function getTagSuggestions(/** @type {number} */ tagId, /** @type {string} */ country) {
  const tags = String(tagId)
  const [best, upcoming] = await Promise.all([
    searchAppIds({ tags, filter: 'topsellers', count: '50' }, country),
    searchAppIds({ tags, filter: 'popularcomingsoon', count: '15' }, country),
  ])
  const ids = [...new Set([...best, ...upcoming])]
  if (ids.length === 0) return []
  const items = await getItems(ids, country, { include_assets: true, include_reviews: true, include_release: true })
  const byId = new Map(items.map((item) => [item.appid, item]))
  const suitable = (/** @type {any} */ item) =>
    item?.type === GAME && item.visible !== false && !(item.content_descriptorids ?? []).some((/** @type {number} */ id) => ADULT_DESCRIPTORS.includes(id))

  const released = best
    .map((id) => byId.get(id))
    .filter((item) => suitable(item) && item.release?.is_coming_soon !== true && (item.reviews?.summary_filtered?.review_score ?? 0) >= MIN_REVIEW_SCORE)
    .slice(0, MAX_RELEASED)
  const soon = upcoming
    .map((id) => byId.get(id))
    .filter((item) => suitable(item) && item.release?.is_coming_soon === true)
    .slice(0, MAX_UPCOMING)

  return [...released, ...soon].map((item) => {
    const best = item.best_purchase_option ?? {}
    return {
      appId: item.appid,
      name: item.name ?? `App ${item.appid}`,
      imageUrl: imageUrl(item.assets, item.assets?.header),
      url: `https://store.steampowered.com/app/${item.appid}/`,
      reviews: reviewSummary(item.reviews?.summary_filtered),
      releaseDate: releaseText(item.release),
      isComingSoon: item.release?.is_coming_soon === true,
      isFree: item.is_free === true,
      priceText: best.formatted_final_price ?? null,
      discountPercent: best.discount_pct ?? 0,
    }
  })
}
