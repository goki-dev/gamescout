import { toGame } from './_lib/gameRecord.js'
import { handler } from './_lib/handler.js'
import { getPrices } from './_lib/itad.js'
import { appIdsOf, countryOf } from './_lib/params.js'
import { getStoreItems } from './_lib/steamStore.js'

/** GET /api/games?appids=1145350,570 → names, images and review scores from Steam, current prices on Steam and other stores from ITAD. */
export const GET = handler(async (query, request) => {
  const appIds = appIdsOf(query)
  const country = countryOf(request)
  const [items, prices] = await Promise.all([getStoreItems(appIds, country), getPrices(appIds, country)])
  const fetchedAt = new Date().toISOString()
  return appIds.map((appId) => toGame(appId, items.get(appId), prices.get(appId), fetchedAt))
})
