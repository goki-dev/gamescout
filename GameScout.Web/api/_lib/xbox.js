import { fetchJson } from './http.js'

// Microsoft's Game Pass lists, as xbox.com uses them. They need no key but aren't documented.
const LISTS = {
  coming: '095bda36-f5cd-43f2-9ee1-0a72f371fb96',
  leaving: '393f05bf-e596-4ef6-9487-6d4fa0eab987',
  // Every game in PC Game Pass: Steam players play on PC.
  pc: 'fdd9e2a7-0fee-49f6-ad69-4354098401ff',
}
/** The lists don't answer for the Philippines store, so use the US one. */
export const GAME_PASS_MARKET = 'US'
const PRODUCT_ID = /^[A-Z0-9]{12}$/
/** Microsoft's store answers about 12 KB a game, so ask in batches. */
const BATCH_SIZE = 50
/** Store image types, best first for a small 16:9 thumbnail. */
const IMAGE_TYPES = ['TitledHeroArt', 'SuperHeroArt', 'BoxArt']

/** Games coming to Game Pass, leaving it soon, and all of PC Game Pass by name, for tagging wishlist games. */
export async function getGamePassChanges() {
  const [coming, leaving, pc] = await Promise.all([listIds(LISTS.coming), listIds(LISTS.leaving), listIds(LISTS.pc)])
  const products = await getProducts([...new Set([...coming, ...leaving, ...pc])])
  const pick = (/** @type {string[]} */ list) => list.flatMap((id) => products.get(id) ?? [])
  return {
    market: GAME_PASS_MARKET,
    coming: pick(coming),
    leaving: pick(leaving),
    // Just enough to match names: the full details of 500 games would be too much to send.
    catalog: pick(pc).map(({ id, name, url }) => ({ id, name, url })),
  }
}

async function listIds(/** @type {string} */ listId) {
  const params = new URLSearchParams({ id: listId, language: 'en-us', market: GAME_PASS_MARKET })
  const data = await fetchJson(`https://catalog.gamepass.com/sigls/v2?${params}`, 'Xbox')
  // The first entry describes the list; the rest are games.
  return (Array.isArray(data) ? data : []).map((entry) => entry?.id).filter((id) => typeof id === 'string' && PRODUCT_ID.test(id))
}

/** Names, images and dates from Microsoft's store. A failed batch only leaves out its own games. */
async function getProducts(/** @type {string[]} */ ids) {
  const batches = []
  for (let i = 0; i < ids.length; i += BATCH_SIZE) batches.push(ids.slice(i, i + BATCH_SIZE))
  const results = await Promise.allSettled(
    batches.map((batch) => {
      const params = new URLSearchParams({ bigIds: batch.join(','), market: GAME_PASS_MARKET, languages: 'en-us', fieldsTemplate: 'browse' })
      return fetchJson(`https://displaycatalog.mp.microsoft.com/v7.0/products?${params}`, 'Xbox')
    }),
  )
  if (batches.length > 0 && results.every((result) => result.status === 'rejected')) throw /** @type {PromiseRejectedResult} */ (results[0]).reason
  const products = results.flatMap((result) => (result.status === 'fulfilled' ? /** @type {any[]} */ (result.value?.Products ?? []) : []))
  return new Map(products.map((product) => [product.ProductId, toGame(product)]))
}

function toGame(/** @type {any} */ product) {
  const local = product.LocalizedProperties?.[0] ?? {}
  const images = /** @type {any[]} */ (local.Images ?? [])
  const image = IMAGE_TYPES.map((type) => images.find((i) => i.ImagePurpose === type)).find(Boolean)
  const name = local.ProductTitle ?? 'Xbox game'
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'game'
  return {
    id: product.ProductId,
    name,
    // Microsoft's image server resizes on request; the originals are up to 4K.
    imageUrl: typeof image?.Uri === 'string' ? `https:${image.Uri}?w=320&h=180&mode=crop` : null,
    url: `https://www.xbox.com/en-US/games/store/${slug}/${product.ProductId}`,
    releaseDate: realDate(product.MarketProperties?.[0]?.OriginalReleaseDate),
  }
}

/** Microsoft marks games without a release date as coming out on Dec 30, 9998. */
function realDate(/** @type {unknown} */ value) {
  if (typeof value !== 'string') return null
  const year = new Date(value).getUTCFullYear()
  return year >= 1970 && year < 9000 ? value : null
}
