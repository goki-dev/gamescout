import { fetchJson } from './http.js'
import { GAME, imageUrl, releaseText, reviewSummary } from './steamItems.js'
import { getItems, searchAppIds } from './steamStore.js'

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
