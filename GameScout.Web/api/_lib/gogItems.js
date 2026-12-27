/** Tags of games GameScout doesn't list. */
const ADULT_TAGS = new Set(['nsfw', 'hentai', 'sexual-content', 'nudity'])

/** Whether GOG tags a product as adult-only. */
export function isAdult(/** @type {any} */ product) {
  return (product?.tags ?? []).some((/** @type {any} */ tag) => ADULT_TAGS.has(tag.slug))
}

/** A GOG product as a Free loot game. GOG's catalog gives a store link; its homepage sections give only a slug. */
export function toGogLoot(/** @type {any} */ product, /** @type {string | null} */ endsAt) {
  const url =
    typeof product.storeLink === 'string'
      ? product.storeLink
      : typeof product.slug === 'string'
        ? `https://www.gog.com/en/game/${encodeURIComponent(product.slug)}`
        : 'https://www.gog.com/'
  return {
    id: `gog-${product.id}`,
    store: 'gog',
    appId: null,
    name: product.title ?? 'GOG game',
    imageUrl: typeof product.coverHorizontal === 'string' ? product.coverHorizontal : null,
    url,
    regularPriceText: product.price?.base ?? null,
    startsAt: null,
    endsAt,
    isMystery: false,
    reviews: null,
  }
}
