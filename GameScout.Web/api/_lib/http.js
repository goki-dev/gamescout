// Shared by the functions in /api. Vercel doesn't publish files in folders starting with "_".

export class HttpError extends Error {
  /** @param {number} status @param {string} message Shown to the user. */
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

/** @param {unknown} data @param {number} [status] */
function json(data, status = 200) {
  // Nothing is stored on the server side; the browser keeps its own copy of prices.
  return Response.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } })
}

/** Wraps a function so errors become { error } JSON instead of a crash page. */
export function handler(/** @type {(query: URLSearchParams, request: Request) => Promise<unknown>} */ run) {
  return async (/** @type {Request} */ request) => {
    try {
      return json(await run(new URL(request.url, 'http://localhost').searchParams, request))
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
  const key = process.env.ITAD_API_KEY
  return `: ${(key ? reason.replaceAll(key, '[key]') : reason).slice(0, 200)}`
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
