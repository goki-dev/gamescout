import { fetchJson } from './http.js'

// Microsoft's Game Pass lists, as xbox.com uses them. They need no key but aren't documented.
const LISTS = { coming: '095bda36-f5cd-43f2-9ee1-0a72f371fb96', leaving: '393f05bf-e596-4ef6-9487-6d4fa0eab987' }
/** The lists don't answer for the Philippines store, so use the US one. */
export const GAME_PASS_MARKET = 'US'
const PRODUCT_ID = /^[A-Z0-9]{12}$/
/** Store image types, best first for a small 16:9 thumbnail. */
const IMAGE_TYPES = ['TitledHeroArt', 'SuperHeroArt', 'BoxArt']

/** Games coming to Game Pass and leaving it soon, with names, images and release dates. */
export async function getGamePassChanges() {
  const [coming, leaving] = await Promise.all([listIds(LISTS.coming), listIds(LISTS.leaving)])
  const ids = [...new Set([...coming, ...leaving])]
  const products = ids.length > 0 ? await getProducts(ids) : new Map()
  const pick = (/** @type {string[]} */ list) => list.flatMap((id) => products.get(id) ?? [])
  return { market: GAME_PASS_MARKET, coming: pick(coming), leaving: pick(leaving) }
}

async function listIds(/** @type {string} */ listId) {
  const params = new URLSearchParams({ id: listId, language: 'en-us', market: GAME_PASS_MARKET })
  const data = await fetchJson(`https://catalog.gamepass.com/sigls/v2?${params}`, 'Xbox')
  // The first entry describes the list; the rest are games.
  return (Array.isArray(data) ? data : []).map((entry) => entry?.id).filter((id) => typeof id === 'string' && PRODUCT_ID.test(id))
}

/** One request to Microsoft's store for all the games. */
async function getProducts(/** @type {string[]} */ ids) {
  const params = new URLSearchParams({ bigIds: ids.join(','), market: GAME_PASS_MARKET, languages: 'en-us', fieldsTemplate: 'browse' })
  const data = await fetchJson(`https://displaycatalog.mp.microsoft.com/v7.0/products?${params}`, 'Xbox')
  const products = /** @type {any[]} */ (data?.Products ?? [])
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
    releaseDate: product.MarketProperties?.[0]?.OriginalReleaseDate ?? null,
  }
}
