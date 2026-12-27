import { handler } from './_lib/handler.js'
import { countryOf } from './_lib/params.js'
import { searchStore } from './_lib/steamStore.js'

/** GET /api/search?q=hades → app ids of matching games on the Steam store. */
export const GET = handler(async (query, request) => {
  const term = (query.get('q') ?? '').trim().slice(0, 100)
  return term.length < 2 ? [] : searchStore(term, countryOf(request))
})
