import { type QueryClient, useQuery } from '@tanstack/react-query'
import { nextPriceUpdate } from '../../api/_lib/priceUpdate.js'
import { LEGENDARY_DISCOUNT } from '../lib/insights'
import { load, save } from '../lib/storage'
import { gamesQuery, insightsQuery, topSalesQuery } from './useGames'

const STORAGE_KEY = 'gamescout.heroImage'

interface SavedHero {
  savedAt: number
  imageUrl: string
}

/** Wide artwork of the best-selling Legendary drop on Steam, whatever is on the user's wishlist. */
async function fetchHeroImage(client: QueryClient): Promise<string | null> {
  const appIds = await client.fetchQuery(topSalesQuery)
  if (appIds.length === 0) return null
  const byId = new Map((await client.fetchQuery(gamesQuery(appIds))).map((game) => [game.appId, game]))

  for (const appId of appIds) {
    const game = byId.get(appId)
    // Smaller discounts can't be Legendary, so don't spend requests on them.
    if (!game?.heroImageUrl || (game.price?.discountPercent ?? 0) < LEGENDARY_DISCOUNT) continue
    // One at a time, stopping at the first: each verdict can cost an ITAD request.
    const insights = await client.fetchQuery(insightsQuery(game))
    if (insights.recommendation.verdict === 'BuyNow') {
      save(STORAGE_KEY, { savedAt: Date.now(), imageUrl: game.heroImageUrl } satisfies SavedHero)
      return game.heroImageUrl
    }
  }
  return null
}

/** Kept in this browser until Steam's next price change, so most visits need no requests. */
export function useHeroImage() {
  const saved = load(STORAGE_KEY) as SavedHero | null
  const isCurrent = saved !== null && nextPriceUpdate(saved.savedAt) > Date.now()
  return useQuery({
    queryKey: ['heroImage'],
    queryFn: ({ client }) => fetchHeroImage(client),
    staleTime: ({ state }) => nextPriceUpdate(state.dataUpdatedAt) - state.dataUpdatedAt,
    initialData: isCurrent ? saved.imageUrl : undefined,
    initialDataUpdatedAt: isCurrent ? saved.savedAt : undefined,
  })
}
