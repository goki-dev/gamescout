import { getCache } from '@vercel/functions'

// Vercel's Runtime Cache: data shared by every run of our functions in the same Vercel region, kept for a set time.
// Only public game data goes here, never anything about a user. On Hobby it's free up to a monthly allowance; past it
// Vercel pauses the cache instead of charging.

/** Kept apart from the other projects on the same Hobby account, which share one cache. */
const NAMESPACE = 'gamescout'

/**
 * A cache that never breaks a request: anything that fails, such as the paused cache, counts as nothing saved, so the
 * site keeps working with more requests to Steam and ITAD.
 * @param {() => { get(key: string): Promise<unknown>, set(key: string, value: unknown, options: { ttl: number }): Promise<unknown> } | null} getStore
 */
export function createSharedCache(getStore) {
  return {
    /** @param {string} key @returns {Promise<any>} The saved value, or null. */
    async get(key) {
      try {
        return (await getStore()?.get(key)) ?? null
      } catch {
        return null
      }
    },
    /** @param {string} key @param {unknown} value @param {number} seconds */
    async set(key, value, seconds) {
      try {
        await getStore()?.set(key, value, { ttl: seconds })
      } catch {
        // Not saved: the next visitor asks Steam and ITAD again.
      }
    },
  }
}

/** Only on Vercel. In tests and local runs nothing is shared, so every request goes to Steam and ITAD. */
export const sharedCache = createSharedCache(() => (process.env.VERCEL ? getCache({ namespace: NAMESPACE }) : null))
