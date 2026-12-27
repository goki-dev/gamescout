import { handler } from './_lib/handler.js'
import { countryOf } from './_lib/params.js'
import { HttpError } from './_lib/httpError.js'
import { getTagNames, getTagSuggestions } from './_lib/steamTags.js'

/** Tags whose games aren't suggested: Sexual Content, Nudity and Hentai. */
const BLOCKED_TAGS = new Set([12095, 6650, 9130])

/**
 * GET /api/suggest?tag=1754 → well-reviewed best sellers and upcoming games with one Steam tag.
 * It's about a tag, not a person: the wishlist stays in the browser, so the answer can be shared between visitors.
 */
export const GET = handler(
  async (query, request) => {
    const raw = query.get('tag') ?? ''
    if (!/^[1-9]\d{0,8}$/.test(raw)) throw new HttpError(400, 'tag must be a Steam tag id.')
    const tagId = Number(raw)
    if (BLOCKED_TAGS.has(tagId)) throw new HttpError(400, "GameScout doesn't suggest games for that tag.")
    const country = countryOf(request)
    const [names, games] = await Promise.all([getTagNames(), getTagSuggestions(tagId, country)])
    const tagName = names.get(tagId)
    if (!tagName) throw new HttpError(404, 'Steam has no tag with that id.')
    return { tagId, tagName, games }
  },
  { shared: true },
)
