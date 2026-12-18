import { type QueryClient, useQuery } from '@tanstack/react-query'
import { nextPriceUpdate } from '../../api/_lib/priceUpdate.js'
import type { StoreGame } from '../api/types'
import { LEGENDARY_DISCOUNT } from '../lib/insights'
import { load, save } from '../lib/storage'
import { gamesQuery, insightsQuery, topSalesQuery } from './useGames'

const STORAGE_KEY = 'gamescout.heroGames'
/** The top Legendary drop and five more. */
const HERO_GAMES = 6

export interface HeroGame {
  appId: number
  name: string
  imageUrl: string
  /** The game's own title art, with a transparent background. */
  logoUrl: string
  storeUrl: string
}

interface SavedHero {
  savedAt: number
  games: HeroGame[]
}

/** Steam's store data doesn't list the title art. Most games have it at this address, but not all. */
const logoUrl = (appId: number) => `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${appId}/logo.png`

function hasLogo(game: StoreGame): Promise<boolean> {
  return new Promise((resolve) => {
    const image = new Image()
    image.onload = () => resolve(true)
    image.onerror = () => resolve(false)
    image.src = logoUrl(game.appId)
  })
}

/** The best-selling Legendary drop on Steam, whatever is on the user's wishlist. */
async function findTopLegendary(client: QueryClient, games: StoreGame[]): Promise<StoreGame | null> {
  for (const game of games) {
    // Smaller discounts can't be Legendary, so don't spend requests on them.
    if ((game.price?.discountPercent ?? 0) < LEGENDARY_DISCOUNT || !(await hasLogo(game))) continue
    // One at a time, stopping at the first: each verdict can cost an ITAD request.
    const insights = await client.fetchQuery(insightsQuery(game))
    if (insights.recommendation.verdict === 'BuyNow') return game
  }
  return null
}

/**
 * The top Legendary drop, then the best sellers on sale. The others don't need a verdict, so they cost no ITAD
 * requests. Leaves out games without title art.
 */
async function fetchHeroGames(client: QueryClient): Promise<HeroGame[]> {
  const appIds = await client.fetchQuery(topSalesQuery)
  if (appIds.length === 0) return []
  const byId = new Map((await client.fetchQuery(gamesQuery(appIds))).map((game) => [game.appId, game]))
  const onSale = appIds
    .flatMap((id) => byId.get(id) ?? [])
    .filter((game) => game.heroImageUrl && (game.price?.discountPercent ?? 0) > 0)

  const legendary = await findTopLegendary(client, onSale)
  const chosen = legendary ? [legendary] : []
  for (const game of onSale) {
    if (chosen.length === HERO_GAMES) break
    if (game !== legendary && (await hasLogo(game))) chosen.push(game)
  }
  const games = chosen.map(({ appId, name, heroImageUrl, storeUrl }) => ({
    appId,
    name,
    imageUrl: heroImageUrl!,
    logoUrl: logoUrl(appId),
    storeUrl,
  }))
  if (games.length > 0) save(STORAGE_KEY, { savedAt: Date.now(), games } satisfies SavedHero)
  return games
}

/** Kept in this browser until Steam's next price change, so most visits need no requests. */
export function useHeroGames() {
  const saved = load(STORAGE_KEY) as SavedHero | null
  const isCurrent = saved !== null && nextPriceUpdate(saved.savedAt) > Date.now()
  return useQuery({
    queryKey: ['heroGames'],
    queryFn: ({ client }) => fetchHeroGames(client),
    staleTime: ({ state }) => nextPriceUpdate(state.dataUpdatedAt) - state.dataUpdatedAt,
    initialData: isCurrent ? saved.games : undefined,
    initialDataUpdatedAt: isCurrent ? saved.savedAt : undefined,
  })
}
