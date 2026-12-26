import { fetchJson } from './http.js'

// IsThereAnyDeal (https://docs.isthereanydeal.com). Only Steam prices are requested.
const STEAM_SHOP_ID = 61

/**
 * @param {string} key From itadKeyFor(). @param {string} path @param {Record<string, string>} params
 * @param {unknown} [body] Sent as POST when given.
 */
function itad(key, path, params, body) {
  const url = `https://api.isthereanydeal.com/${path}?${new URLSearchParams({ key, ...params })}`
  return fetchJson(
    url,
    'IsThereAnyDeal',
    body === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) },
  )
}

/** The app uses value × 100 for every currency, as Steam does, so convert "amount" rather than use "amountInt". */
const cents = (/** @type {{ amount: number }} */ money) => Math.round(money.amount * 100)

/** ITAD's game id per Steam app id. Apps ITAD doesn't know are left out. These ids never change. */
export async function getItadIds(/** @type {number[]} */ appIds, /** @type {string} */ key) {
  const idByApp = await itad(key, `lookup/id/shop/${STEAM_SHOP_ID}/v1`, {}, appIds.map((id) => `app/${id}`))
  return new Map(
    appIds.filter((id) => idByApp[`app/${id}`]).map((id) => [id, /** @type {string} */ (idByApp[`app/${id}`])]),
  )
}

/** Current Steam price per app id. Apps ITAD doesn't know are left out. */
export async function getPrices(/** @type {number[]} */ appIds, /** @type {string} */ country, /** @type {string} */ key) {
  const itadIds = await getItadIds(appIds, key)
  const known = appIds.filter((id) => itadIds.has(id))
  if (known.length === 0) return new Map()

  const results = await itad(
    key,
    'games/prices/v3',
    { country, shops: String(STEAM_SHOP_ID) },
    known.map((id) => itadIds.get(id)),
  )
  const byItadId = new Map(results.map((/** @type {any} */ r) => [r.id, r]))

  return new Map(
    known.map((appId) => {
      const itadId = itadIds.get(appId)
      const deal = byItadId.get(itadId)?.deals?.find((/** @type {any} */ d) => d.shop?.id === STEAM_SHOP_ID)
      return [
        appId,
        {
          itadId,
          price: deal
            ? {
                currency: deal.price.currency,
                finalCents: cents(deal.price),
                initialCents: cents(deal.regular ?? deal.price),
                discountPercent: deal.cut ?? 0,
              }
            : null,
          expiry: deal?.expiry ?? null,
        },
      ]
    }),
  )
}

/** Every Steam price change ITAD has for a game, oldest first. */
export async function getHistory(
  /** @type {string} */ itadId,
  /** @type {string} */ country,
  /** @type {string} */ key,
) {
  const entries = await itad(key, 'games/history/v2', {
    id: itadId,
    country,
    shops: String(STEAM_SHOP_ID),
    since: '2003-01-01T00:00:00Z', // Before Steam's store existed; without it ITAD only returns recent changes.
  })
  return entries
    .filter((/** @type {any} */ e) => e.deal?.price && !Number.isNaN(Date.parse(e.timestamp)))
    .map((/** @type {any} */ e) => ({
      at: new Date(e.timestamp).toISOString(),
      priceCents: cents(e.deal.price),
      currency: e.deal.price.currency,
      discountPercent: e.deal.cut ?? 0,
    }))
    .sort((/** @type {any} */ a, /** @type {any} */ b) => a.at.localeCompare(b.at))
}
