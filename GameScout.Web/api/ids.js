import { handler } from './_lib/handler.js'
import { appIdsOf } from './_lib/params.js'
import { getItadIds } from './_lib/itad.js'

/**
 * GET /api/ids?appids=1145350,570 → { "1145350": "<ITAD game id>", "570": null }. For the Wishlist Lows extension,
 * which keeps the ids because they never change, then asks /api/history for each game on sale.
 */
export const GET = handler(async (query) => {
  const appIds = appIdsOf(query)
  const itadIds = await getItadIds(appIds)
  return Object.fromEntries(appIds.map((id) => [id, itadIds.get(id) ?? null]))
})
