import { isAdult, toGogLoot } from './gogItems.js'
import { fetchJson } from './http.js'

/** GOG's homepage, in its page-sections API. */
const HOMEPAGE = 'https://sections.gog.com/v1/pages/2f'

/**
 * The game GOG gives away from its homepage banner, with when the giveaway ends. These keep their normal price in
 * GOG's catalog, so the catalog check can't see them. Takes one request, and a second only while a giveaway runs.
 */
export async function getGogHomepageGiveaways(/** @type {string} */ country) {
  const params = new URLSearchParams({ countryCode: country, locale: 'en-US', currencyCode: 'USD' })
  const page = await fetchJson(`${HOMEPAGE}?${params}`, 'GOG')
  const ids = (/** @type {any[]} */ (page?.sections ?? []))
    .filter((section) => section.sectionType === 'GIVEAWAY_SECTION' && typeof section.sectionId === 'string')
    .map((section) => section.sectionId)

  const sections = await Promise.all(
    ids.map((id) => fetchJson(`${HOMEPAGE}/sections/${encodeURIComponent(id)}?${params}`, 'GOG')),
  )
  return sections.flatMap((section) => {
    const { product, endDate } = section?.properties ?? {}
    if (!product?.id || isAdult(product)) return []
    const ends = Date.parse(endDate)
    // A banner can outlive its giveaway; skip it once the end date has passed.
    if (Number.isFinite(ends) && ends <= Date.now()) return []
    return [toGogLoot(product, Number.isFinite(ends) ? new Date(ends).toISOString() : null)]
  })
}
