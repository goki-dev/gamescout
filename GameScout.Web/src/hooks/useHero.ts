import { type QueryClient, useQuery } from '@tanstack/react-query'
import { nextPriceUpdate } from '../../api/_lib/priceUpdate.js'
import { api } from '../api/client'
import type { StoreDetails, StoreGame } from '../api/types'
import { LEGENDARY_DISCOUNT } from '../lib/insights'
import { load, save } from '../lib/storage'
import { gamesQuery, insightsQuery, topSalesQuery } from './useGames'

const STORAGE_KEY = 'gamescout.hero'
const HERO_GAMES = 3

export interface HeroGame extends StoreDetails {
  game: StoreGame
  reason: string
}
interface SavedHero {
  savedAt: number
  games: HeroGame[]
}

/** The best-selling Legendary drops on Steam, whatever is on the user's wishlist. */
async function fetchHero(client: QueryClient): Promise<HeroGame[]> {
  const appIds = await client.fetchQuery(topSalesQuery)
  if (appIds.length === 0) return []
  const byId = new Map((await client.fetchQuery(gamesQuery(appIds))).map((game) => [game.appId, game]))
  // Smaller discounts can't be Legendary, so don't spend requests on them.
  const candidates = appIds
    .flatMap((id) => byId.get(id) ?? [])
    .filter((game) => (game.price?.discountPercent ?? 0) >= LEGENDARY_DISCOUNT)

  const found: { game: StoreGame; reason: string }[] = []
  // A few at a time, stopping as soon as there are enough: each one can cost an ITAD request.
  for (let i = 0; i < candidates.length && found.length < HERO_GAMES; i += HERO_GAMES) {
    const batch = candidates.slice(i, i + HERO_GAMES)
    const insights = await Promise.allSettled(batch.map((game) => client.fetchQuery(insightsQuery(game))))
    insights.forEach((result, j) => {
      if (result.status !== 'fulfilled') return
      const { verdict, reason } = result.value.recommendation
      if (verdict === 'BuyNow') found.push({ game: batch[j], reason })
    })
  }
  const top = found.slice(0, HERO_GAMES)
  if (top.length === 0) return []

  const details = new Map((await api.getDetails(top.map(({ game }) => game.appId))).map((item) => [item.appId, item]))
  const games = top.map(({ game, reason }) => {
    const item = details.get(game.appId)
    return {
      game,
      reason,
      appId: game.appId,
      description: item?.description ?? '',
      genres: item?.genres ?? [],
      heroImageUrl: item?.heroImageUrl ?? game.headerImageUrl,
    }
  })
  save(STORAGE_KEY, { savedAt: Date.now(), games } satisfies SavedHero)
  return games
}

/** Kept in this browser until Steam's next price change, so most visits need no requests. */
export function useHero() {
  const saved = load(STORAGE_KEY) as SavedHero | null
  const isCurrent = saved !== null && nextPriceUpdate(saved.savedAt) > Date.now()
  return useQuery({
    queryKey: ['hero'],
    queryFn: ({ client }) => fetchHero(client),
    staleTime: ({ state }) => nextPriceUpdate(state.dataUpdatedAt) - state.dataUpdatedAt,
    initialData: isCurrent ? saved.games : undefined,
    initialDataUpdatedAt: isCurrent ? saved.savedAt : undefined,
  })
}
