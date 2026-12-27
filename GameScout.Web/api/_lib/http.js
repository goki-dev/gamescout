// Requests to other services (Steam, ITAD, Epic, GOG, Xbox). Every outside request goes through here.
import { HttpError } from './httpError.js'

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
