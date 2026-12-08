import type { GameSearchResult, RefreshResult, WishlistItem } from './types'

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      ...init,
      headers: { Accept: 'application/json', 'Content-Type': 'application/json', ...init?.headers },
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new ApiError(0, "Can't reach the GameScout API. Is it running?")
  }

  if (!response.ok) {
    let message = `Request failed (${response.status})`
    try {
      // The API answers errors with RFC 7807 problem details.
      const problem = await response.json()
      message = problem.detail ?? problem.title ?? message
    } catch {
      // Not JSON; keep the generic message.
    }
    throw new ApiError(response.status, message)
  }

  return response.status === 204 ? (undefined as T) : ((await response.json()) as T)
}

export const api = {
  searchGames: (query: string, signal?: AbortSignal) =>
    request<GameSearchResult[]>(`/games/search?q=${encodeURIComponent(query)}`, { signal }),

  getWishlist: () => request<WishlistItem[]>('/wishlist'),

  addToWishlist: (appId: number) =>
    request<WishlistItem>('/wishlist', { method: 'POST', body: JSON.stringify({ appId }) }),

  removeFromWishlist: (appId: number) => request<void>(`/wishlist/${appId}`, { method: 'DELETE' }),

  reorderWishlist: (appIds: number[]) =>
    request<WishlistItem[]>('/wishlist/order', { method: 'PUT', body: JSON.stringify({ appIds }) }),

  refreshPrices: () => request<RefreshResult>('/wishlist/refresh', { method: 'POST' }),
}
