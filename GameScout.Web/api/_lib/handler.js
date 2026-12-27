// Shared by the functions in /api. Vercel doesn't publish files in folders starting with "_".
import { HttpError } from './httpError.js'
import { nextPriceUpdate } from './priceUpdate.js'

/** @param {unknown} data @param {number} [status] @param {Record<string, string>} [headers] */
function json(data, status = 200, headers = {}) {
  // The browser keeps its own copy of prices, so it shouldn't also cache responses.
  return Response.json(data, { status, headers: { 'Cache-Control': 'private, no-store', ...headers } })
}

/** Lets Vercel give visitors from the same country the same response for `seconds`, or until Steam's next price change. */
function sharedCacheHeaders(/** @type {number | undefined} */ maxSeconds) {
  const untilUpdate = Math.ceil((nextPriceUpdate() - Date.now()) / 1000)
  const seconds = maxSeconds === undefined ? untilUpdate : Math.min(maxSeconds, untilUpdate)
  return { 'Vercel-CDN-Cache-Control': `max-age=${seconds}`, Vary: 'X-Vercel-IP-Country' }
}

/**
 * Wraps a function so errors become { error } JSON instead of a crash page. Errors are never shared.
 * @param {(query: URLSearchParams, request: Request) => Promise<unknown>} run
 * @param {{ shared?: boolean | number }} [options] Only set `shared` for public game data, never for anything about a user.
 *   A number shares it for at most that many seconds.
 */
export function handler(run, { shared = false } = {}) {
  return async (/** @type {Request} */ request) => {
    try {
      const data = await run(new URL(request.url, 'http://localhost').searchParams, request)
      return json(data, 200, shared === false ? {} : sharedCacheHeaders(shared === true ? undefined : shared))
    } catch (error) {
      if (error instanceof HttpError) return json({ error: error.message }, error.status)
      console.error(error)
      return json({ error: 'Something went wrong. Try again.' }, 500)
    }
  }
}
