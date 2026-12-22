import type { GamePassChanges, Giveaway, TagSuggestions, PricePoint, SteamWishlistItem, SteamProfile, StoreGame } from './types'

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function get<T>(path: string, params: Record<string, string>, signal?: AbortSignal): Promise<T> {
  let response: Response
  try {
    response = await fetch(`/api/${path}?${new URLSearchParams(params)}`, { signal })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new ApiError(0, "Can't reach GameScout. Check your connection.")
  }

  const body = await response.json().catch(() => null)
  if (!response.ok || body === null) {
    throw new ApiError(response.status, body?.error ?? `Request failed (${response.status})`)
  }
  return body as T
}

/** The functions in /api. */
export const api = {
  getWishlist: (steamId: string) => get<SteamWishlistItem[]>('wishlist', { steamid: steamId }),
  resolveProfileName: (name: string) => get<{ steamId: string }>('resolve', { name }),
  getProfile: (steamId: string) => get<SteamProfile>('profile', { steamid: steamId }),
  getTopSales: () => get<number[]>('topsales', {}),
  getGames: (appIds: number[]) => get<StoreGame[]>('games', { appids: appIds.join(',') }),
  getHistory: (itadId: string) => get<PricePoint[]>('history', { id: itadId }),
  getFreeGames: () => get<Giveaway[]>('freegames', {}),
  getGamePass: () => get<GamePassChanges>('gamepass', {}),
  getSuggestions: (tagId: number) => get<TagSuggestions>('suggest', { tag: String(tagId) }),
  searchGames: (query: string, signal?: AbortSignal) => get<number[]>('search', { q: query }, signal),
}
