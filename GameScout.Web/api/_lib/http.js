// Shared by the functions in /api. Vercel doesn't publish files in folders starting with "_".
import { nextPriceUpdate } from './priceUpdate.js'

export class HttpError extends Error {
  /** @param {number} status @param {string} message Shown to the user. */
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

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

/** The steamid in the query. */
export function steamIdOf(/** @type {URLSearchParams} */ query) {
  const steamId = query.get('steamid') ?? ''
  // Newer accounts have IDs that start with 765612 instead of 7656119.
  if (!/^76561(19|20)\d{10}$/.test(steamId)) throw new HttpError(400, "That isn't a valid Steam ID.")
  return steamId
}

/** Up to `max` Steam app ids from the `appids` query, without repeats. */
export function appIdsOf(/** @type {URLSearchParams} */ query, max = 50) {
  const raw = (query.get('appids') ?? '').split(',')
  if (raw.length > max || !raw.every((id) => /^[1-9]\d{0,9}$/.test(id))) {
    throw new HttpError(400, `appids must be 1 to ${max} Steam app ids.`)
  }
  return [...new Set(raw.map(Number))]
}

/** Two-letter store region from the visitor's location. Vercel adds this header; it's missing in local dev. */
export function countryOf(/** @type {Request} */ request) {
  const country = request.headers.get('x-vercel-ip-country') ?? 'PH'
  return /^[A-Z]{2}$/i.test(country) ? country.toUpperCase() : 'PH'
}

/** ITAD explains errors as { reason_phrase }, e.g. ": Invalid API key". Empty when there's no explanation. */
async function errorReason(/** @type {Response} */ response) {
  const body = await response.json().catch(() => null)
  const reason = body?.reason_phrase
  if (typeof reason !== 'string' || reason === '') return ''
  // Hard-coded rather than imported from itadKey.js, which imports this file.
  // Longest first, so one key containing the other can't leave part of it showing.
  const keys = ['ITAD_API_KEY', 'ITAD_EXTENSION_KEY']
    .map((name) => process.env[name] ?? '')
    .filter(Boolean)
    .sort((x, y) => y.length - x.length)
  const hidden = keys.reduce((text, key) => text.replaceAll(key, '[key]'), reason)
  return `: ${hidden.slice(0, 200)}`
}

/** @param {string} service Name used in error messages. */
async function request(/** @type {string} */ url, service, /** @type {RequestInit} */ init = {}) {
  let response
  try {
    response = await fetch(url, {
      ...init,
      headers: { 'User-Agent': 'GameScout/1.0', ...init.headers },
      signal: AbortSignal.timeout(15_000),
    })
  } catch {
    throw new HttpError(502, `Couldn't reach ${service}. Try again in a moment.`)
  }
  if (response.status === 429) throw new HttpError(429, `${service} is limiting requests. Try again in a few minutes.`)
  if (!response.ok) {
    // Don't log the URL's query: it can contain the API key.
    const reason = await errorReason(response)
    console.error(`${service} returned ${response.status}${reason} for ${url.split('?')[0]}`)
    throw new HttpError(502, `${service} returned an error (${response.status}${reason}).`)
  }
  return response
}

/** Fetches text from another service. @param {string} service Name used in error messages. */
export async function fetchText(/** @type {string} */ url, service) {
  return (await request(url, service)).text()
}

/** Fetches JSON from another service. @param {string} service Name used in error messages. */
export async function fetchJson(/** @type {string} */ url, service, /** @type {RequestInit} */ init = {}) {
  const response = await request(url, service, init)
  try {
    return await response.json()
  } catch {
    throw new HttpError(502, `${service} sent an unreadable answer. Try again in a moment.`)
  }
}
