/** Turns Steam's raw store data into what GameScout sends to the browser. No network requests. */

const IMAGE_BASE = 'https://shared.akamai.steamstatic.com/store_item_assets/'

/** Steam's app type for games. DLC is 4, for example. */
export const GAME = 0

/** Steam's app type for software, such as Lossless Scaling or Wallpaper Engine. */
export const SOFTWARE = 6

/** What search finds: games and software people wishlist, not DLC, soundtracks or videos. */
export const SEARCHABLE_TYPES = new Set([GAME, SOFTWARE])

/** What a wishlist card needs about a game. */
export function toStoreItem(/** @type {any} */ item) {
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
export function reviewSummary(/** @type {any} */ summary) {
  if (!summary?.review_count) return null
  return {
    score: summary.review_score ?? 0,
    label: summary.review_score_label ?? '',
    percentPositive: summary.percent_positive ?? 0,
    count: summary.review_count,
  }
}

/** A store image's full address, from the item's asset format. */
export function imageUrl(/** @type {any} */ assets, /** @type {string | undefined} */ file) {
  return assets?.asset_url_format && file ? IMAGE_BASE + assets.asset_url_format.replace('${FILENAME}', file) : null
}

/** A release date as people say it, keeping Steam's vague dates vague. */
export function releaseText(/** @type {any} */ release) {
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

/** The deepest-discounted bundle that includes the game, if any. */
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
export function discountEnd(/** @type {any} */ option) {
  const ends = (option.active_discounts ?? []).map((/** @type {any} */ d) => d.discount_end_date).filter((/** @type {any} */ d) => d > 0)
  return ends.length > 0 ? new Date(Math.min(...ends) * 1000).toISOString() : null
}
