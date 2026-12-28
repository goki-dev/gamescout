import assert from 'node:assert/strict'
import { afterEach, beforeEach, test } from 'node:test'
import { GET as freeGames } from '../api/freegames.js'
import { GET as gamePass } from '../api/gamepass.js'
import { GET as games } from '../api/games.js'
import { GET as history } from '../api/history.js'
import { GET as ids } from '../api/ids.js'
import { GET as profile } from '../api/profile.js'
import { GET as resolve } from '../api/resolve.js'
import { GET as search } from '../api/search.js'
import { GET as suggest } from '../api/suggest.js'
import { GET as topSales } from '../api/topsales.js'
import { GET as wishlist } from '../api/wishlist.js'

const HADES = '018d937f-07fc-72ed-8517-d8e24cb1eb22'
const realFetch = globalThis.fetch
let calls: { url: URL; init?: RequestInit }[] = []

function mockFetch(routes: Record<string, unknown>) {
  globalThis.fetch = (async (input: string, init?: RequestInit) => {
    const url = new URL(input)
    calls.push({ url, init })
    const body = routes[url.pathname]
    return body instanceof Response ? body : Response.json(body ?? null, { status: body === undefined ? 404 : 200 })
  }) as typeof fetch
}
const request = (path: string, headers: Record<string, string> = {}) =>
  new Request(`https://x.test/api/${path}`, { headers: { 'x-vercel-ip-country': 'PH', ...headers } })
const fromExtension = { 'x-gamescout-app': 'wishlist-lows' }

beforeEach(() => {
  calls = []
  process.env.ITAD_API_KEY = 'secret'
})
afterEach(() => {
  globalThis.fetch = realFetch
})

test('wishlist: returns games, and an empty list for private wishlists', async () => {
  mockFetch({ '/IWishlistService/GetWishlist/v1/': { response: { items: [{ appid: 570, priority: 1, date_added: 1700000000 }] } } })
  const response = await wishlist(request('wishlist?steamid=76561197960287930'))
  assert.deepEqual(await response.json(), [{ appId: 570, priority: 1, addedAt: '2023-11-14T22:13:20.000Z' }])
  assert.equal(response.headers.get('cache-control'), 'private, no-store')

  mockFetch({ '/IWishlistService/GetWishlist/v1/': { response: {} } })
  assert.deepEqual(await (await wishlist(request('wishlist?steamid=76561197960287930'))).json(), [])
})

test('invalid input is refused without calling anyone', async () => {
  mockFetch({})
  assert.equal((await wishlist(request('wishlist?steamid=1&x=2'))).status, 400)
  assert.equal((await profile(request('profile?steamid=../x'))).status, 400)
  assert.equal((await games(request('games?appids=1,abc'))).status, 400)
  assert.equal((await games(request('games'))).status, 400)
  assert.equal((await games(request(`games?appids=${Array(51).fill(1).join()}`))).status, 400)
  assert.equal((await history(request('history?id=../x'))).status, 400)
  assert.equal((await ids(request('ids?appids=570,-1'))).status, 400)
  assert.equal(calls.length, 0)
})

const steamItems = {
  response: {
    store_items: [
      {
        appid: 1145350,
        name: 'Hades II',
        assets: { asset_url_format: 'steam/apps/1145350/${FILENAME}?t=1', header: 'abc/header.jpg', library_capsule: 'def/library_capsule.jpg', library_hero: 'ghi/library_hero.jpg' },
        release: { steam_release_date: 1758816089 },
        reviews: { summary_filtered: { review_count: 1200, percent_positive: 95, review_score: 9, review_score_label: 'Overwhelmingly Positive' } },
        best_purchase_option: { discount_pct: 20, active_discounts: [{ discount_end_date: 1797530400 }] },
        purchase_options: [
          { bundleid: 61368, purchase_option_name: 'Hades + Hades II', formatted_final_price: '₱2,110.50', discount_pct: 30 },
        ],
      },
      { appid: 570, name: 'Dota 2', is_free: true, reviews: { summary_filtered: { review_count: 0 } } },
    ],
  },
}

test('games: combines Steam details with ITAD prices for the visitor’s country', async () => {
  mockFetch({
    '/IStoreBrowseService/GetItems/v1/': steamItems,
    '/lookup/id/shop/61/v1': { 'app/1145350': HADES, 'app/570': null, 'app/99': null },
    '/games/prices/v3': [
      {
        id: HADES,
        deals: [
          { shop: { id: 61 }, price: { amount: 728, currency: 'PHP' }, regular: { amount: 910 }, cut: 20, expiry: null },
          {
            shop: { id: 36, name: 'GreenManGaming' },
            price: { amount: 650.5, currency: 'PHP' },
            regular: { amount: 910 },
            cut: 29,
            expiry: '2026-12-31T23:59:00+01:00',
            drm: [{ id: 61, name: 'Steam' }],
            url: 'https://itad.test/gmg',
          },
          { shop: { id: 35, name: 'GOG' }, price: { amount: 15.99, currency: 'USD' }, regular: { amount: 19.99 }, cut: 20, drm: [], url: 'javascript:x' },
          { shop: { id: 99, name: 'Unwanted' }, price: { amount: 1, currency: 'PHP' }, regular: { amount: 9 }, cut: 90 },
        ],
      },
    ],
  })
  const [hades, dota, unknown] = await (await games(request('games?appids=1145350,570,99'))).json()
  // Other stores come from the same ITAD request: Steam's currency first, then others, only the chosen stores, safe links.
  assert.deepEqual(hades.storeDeals, [
    {
      store: 'Green Man Gaming',
      priceCents: 65050,
      regularCents: 91000,
      currency: 'PHP',
      discountPercent: 29,
      endsAt: '2026-12-31T22:59:00.000Z',
      drm: ['Steam'],
      url: 'https://itad.test/gmg',
    },
    { store: 'GOG', priceCents: 1599, regularCents: 1999, currency: 'USD', discountPercent: 20, endsAt: null, drm: [], url: null },
  ])
  assert.deepEqual(dota.storeDeals, [])

  assert.equal(hades.name, 'Hades II')
  assert.equal(hades.headerImageUrl, 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1145350/abc/header.jpg?t=1')
  assert.equal(hades.posterImageUrl, 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1145350/def/library_capsule.jpg?t=1')
  assert.equal(hades.heroImageUrl, 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1145350/ghi/library_hero.jpg?t=1')
  assert.equal(hades.releaseDate, 'Sep 25, 2025')
  assert.deepEqual(hades.reviews, { score: 9, label: 'Overwhelmingly Positive', percentPositive: 95, count: 1200 })
  assert.deepEqual([dota.reviews, unknown.reviews], [null, null])
  assert.deepEqual(hades.price, { currency: 'PHP', finalCents: 72800, initialCents: 91000, discountPercent: 20 })
  assert.equal(hades.saleEndsAt, '2026-12-17T18:00:00.000Z')
  assert.equal(hades.bundleDeal.priceText, '₱2,110.50')
  assert.deepEqual([dota.isFree, dota.price], [true, null])
  assert.equal(unknown.name, 'App 99')

  const prices = calls.find((c) => c.url.pathname === '/games/prices/v3')
  assert.equal(prices?.url.searchParams.get('country'), 'PH')
  assert.equal(prices?.url.searchParams.get('shops'), '61,35,16,36,6')
  assert.equal(prices?.init?.body, JSON.stringify([HADES]))
  assert.equal(calls.filter((c) => c.url.pathname === '/games/prices/v3').length, 1)
})

test('games: a regular price of 0 means free, but a giveaway keeps its price', async () => {
  const OTHER = HADES.replace('018d', '018e')
  const deal = (amount: number, regular: number, cut: number) => [
    { shop: { id: 61 }, price: { amount, currency: 'PHP' }, regular: { amount: regular }, cut, expiry: null },
  ]
  mockFetch({
    '/IStoreBrowseService/GetItems/v1/': { response: {} },
    '/lookup/id/shop/61/v1': { 'app/1': HADES, 'app/2': OTHER },
    '/games/prices/v3': [
      { id: HADES, deals: deal(0, 0, 0) },
      { id: OTHER, deals: deal(0, 500, 100) },
    ],
  })
  const [free, giveaway] = await (await games(request('games?appids=1,2'))).json()
  assert.deepEqual([free.isFree, free.price], [true, null])
  assert.deepEqual([giveaway.isFree, giveaway.price.discountPercent], [false, 100])
})

test('history: sorted, oldest first', async () => {
  const entry = (timestamp: string, amount: number) => ({ timestamp, deal: { price: { amount, currency: 'PHP' }, cut: amount < 900 ? 50 : 0 } })
  mockFetch({ '/games/history/v2': [entry('2026-05-01T17:00:00Z', 455), entry('2025-01-01T18:00:00+01:00', 910.5), { timestamp: 'x', deal: null }] })
  assert.deepEqual(await (await history(request(`history?id=${HADES}`))).json(), [
    { at: '2025-01-01T17:00:00.000Z', priceCents: 91050, currency: 'PHP', discountPercent: 0 },
    { at: '2026-05-01T17:00:00.000Z', priceCents: 45500, currency: 'PHP', discountPercent: 50 },
  ])
})

test('only a successful price history is shared between visitors, per country, until the next price change', async () => {
  const sharedFor = (response: Response) => response.headers.get('vercel-cdn-cache-control')
  mockFetch({ '/games/history/v2': [], '/IWishlistService/GetWishlist/v1/': { response: {} } })
  const response = await history(request(`history?id=${HADES}`))
  const seconds = Number(/^max-age=(\d+)$/.exec(sharedFor(response) ?? '')?.[1])
  assert.ok(seconds > 0 && seconds <= 25 * 3600)
  assert.equal(response.headers.get('vary'), 'X-Vercel-IP-Country')
  assert.equal(response.headers.get('cache-control'), 'private, no-store')
  assert.equal(sharedFor(await wishlist(request('wishlist?steamid=76561197960287930'))), null)

  mockFetch({ '/games/history/v2': new Response('', { status: 429 }) })
  assert.equal(sharedFor(await history(request(`history?id=${HADES}`))), null)
})

test('profile: returns only the name and avatar', async () => {
  const page = `<?xml version="1.0"?><profile><steamID64>76561197960287930</steamID64><steamID><![CDATA[Tom & <Jerry>]]></steamID>
    <avatarIcon><![CDATA[https://avatars.test/a.jpg]]></avatarIcon><avatarMedium><![CDATA[https://avatars.test/a_medium.jpg]]></avatarMedium>
    <realname><![CDATA[Private Person]]></realname></profile>`
  const path = '/profiles/76561197960287930/'
  mockFetch({ [path]: new Response(page) })
  assert.deepEqual(await (await profile(request('profile?steamid=76561197960287930'))).json(), {
    name: 'Tom & <Jerry>',
    avatarUrl: 'https://avatars.test/a_medium.jpg',
  })

  mockFetch({ [path]: new Response('<html><title>Steam Community :: Error</title></html>') })
  assert.equal((await profile(request('profile?steamid=76561197960287930'))).status, 404)
})

test('top sales: reads app ids from images, skips packages and returns at most 54', async () => {
  const logo = (path: string) => ({ name: 'x', logo: `https://shared.test/store_item_assets/steam/${path}/abc/capsule_sm_120.jpg?t=1` })
  const many = Array.from({ length: 80 }, (_, i) => logo(`apps/${i + 100}`))
  mockFetch({ '/search/results/': { items: [logo('apps/3240220'), logo('subs/1150220'), logo('apps/3240220'), {}, ...many] } })
  const ids = await (await topSales(request('topsales'))).json()
  assert.deepEqual(ids.slice(0, 2), [3240220, 100])
  assert.equal(ids.length, 54)
  assert.equal(calls[0].url.searchParams.get('cc'), 'PH')
})

test('search: returns games and software, not DLC or soundtracks, best match first', async () => {
  mockFetch({
    '/api/storesearch/': {
      items: [{ type: 'app', id: 3 }, { type: 'app', id: 1 }, { type: 'sub', id: 2 }, { type: 'app', id: 9 }, { type: 'app', id: 993090 }, { type: 'app', id: 7 }],
    },
    '/IStoreBrowseService/GetItems/v1/': {
      // Lossless Scaling is software (6); 4 is DLC, 5 a soundtrack.
      response: { store_items: [{ appid: 1, type: 0 }, { appid: 3, type: 0 }, { appid: 9, type: 4 }, { appid: 993090, type: 6 }, { appid: 7, type: 5 }] },
    },
  })
  assert.deepEqual(await (await search(request('search?q=ab'))).json(), [3, 1, 993090])

  mockFetch({ '/api/storesearch/': { items: [] } })
  assert.deepEqual(await (await search(request('search?q=zzz'))).json(), [])
  assert.equal(calls.filter((c) => c.url.pathname.includes('GetItems')).length, 1)
})

test('errors are readable and never include the key', async (t) => {
  const log = t.mock.method(console, 'error', () => {})
  mockFetch({ '/games/history/v2': new Response('no', { status: 403 }) })
  const denied = await history(request(`history?id=${HADES}`))
  assert.deepEqual([denied.status, await denied.json()], [502, { error: 'IsThereAnyDeal returned an error (403).' }])
  assert.ok(!JSON.stringify(log.mock.calls.map((c) => c.arguments)).includes('secret'))

  mockFetch({ '/games/history/v2': Response.json({ reason_phrase: 'Bad key secret' }, { status: 403 }) })
  assert.deepEqual(await (await history(request(`history?id=${HADES}`))).json(), {
    error: 'IsThereAnyDeal returned an error (403: Bad key [key]).',
  })

  mockFetch({ '/games/history/v2': new Response('', { status: 429 }) })
  assert.equal((await history(request(`history?id=${HADES}`))).status, 429)

  delete process.env.ITAD_API_KEY
  assert.deepEqual(await (await history(request(`history?id=${HADES}`))).json(), { error: 'ITAD_API_KEY is not set on the server.' })
})

test('ids: ITAD ids for Steam app ids, null when ITAD has none', async () => {
  mockFetch({ '/lookup/id/shop/61/v1': { 'app/1145350': HADES, 'app/570': null } })
  const response = await ids(request('ids?appids=1145350,570,1145350', fromExtension))
  assert.deepEqual(await response.json(), { 1145350: HADES, 570: null })
  assert.equal(response.headers.get('cache-control'), 'private, no-store')
  assert.deepEqual(JSON.parse(String(calls[0].init?.body)), ['app/1145350', 'app/570'])
  assert.equal(calls[0].url.searchParams.get('key'), 'secret') // the extension shares GameScout's key
})

test('resolve: a custom profile name becomes a Steam ID', async () => {
  mockFetch({
    '/id/gabelogannewell/': new Response('<profile><steamID64>76561197960287930</steamID64></profile>'),
    '/id/nobody-here/': new Response('<response><error><![CDATA[The specified profile could not be found.]]></error></response>'),
  })
  const found = await resolve(request('resolve?name=gabelogannewell'))
  assert.deepEqual(await found.json(), { steamId: '76561197960287930' })
  assert.equal(found.headers.get('cache-control'), 'private, no-store')
  assert.equal((await resolve(request('resolve?name=nobody-here'))).status, 404)

  calls = []
  assert.equal((await resolve(request('resolve?name=../x'))).status, 400)
  assert.equal(calls.length, 0)
})

test('freegames: Steam giveaways and Epic free games, shared for at most an hour', async () => {
  const epicGame = (title: string, start: string, end: string, upcoming = false) => {
    const promo = [{ promotionalOffers: [{ startDate: start, endDate: end, discountSetting: { discountPercentage: 0 } }] }]
    return {
      id: title,
      title,
      keyImages: [{ type: 'OfferImageWide', url: `https://cdn.test/${title}.jpg` }],
      catalogNs: { mappings: [{ pageSlug: title.toLowerCase() }] },
      price: { totalPrice: { originalPrice: 109900, fmtPrice: { originalPrice: '₱1,099.00' } } },
      promotions: upcoming ? { promotionalOffers: [], upcomingPromotionalOffers: promo } : { promotionalOffers: promo, upcomingPromotionalOffers: [] },
    }
  }
  const day = 86_400_000
  const iso = (offset: number) => new Date(Date.now() + offset).toISOString()
  mockFetch({
    '/search/results/': {
      items: [{ logo: 'https://x.test/steam/apps/24010/a/capsule.jpg' }, { logo: 'https://x.test/steam/apps/7/a/capsule.jpg' }, { logo: 'https://x.test/steam/apps/8/a/capsule.jpg' }],
    },
    '/IStoreBrowseService/GetItems/v1/': {
      response: {
        store_items: [
          {
            appid: 24010,
            type: 0,
            name: 'Train Simulator Classic',
            assets: { asset_url_format: 'steam/apps/24010/${FILENAME}', header: 'h.jpg' },
            best_purchase_option: { discount_pct: 100, formatted_original_price: '₱499.00', active_discounts: [{ discount_end_date: 1799085600 }] },
          },
          {
            // Steam's "free temporarily" flag on a game that's only 80% off isn't a giveaway.
            appid: 7,
            type: 0,
            name: 'Flagged, but on sale',
            is_free_temporarily: true,
            best_purchase_option: { discount_pct: 80, formatted_original_price: '₱910.00', active_discounts: [{ discount_end_date: 1799085600 }] },
          },
          { appid: 8, type: 0, name: 'Just on sale', best_purchase_option: { discount_pct: 80 } },
        ],
      },
    },
    '/freeGamesPromotions': {
      data: {
        Catalog: {
          searchStore: {
            elements: [
              epicGame('Later', iso(day), iso(2 * day), true),
              epicGame('Now', iso(-day), iso(day / 2)),
              epicGame('Mystery Game 7', iso(2 * day), iso(3 * day), true),
              { title: 'Discounted only', promotions: { promotionalOffers: [{ promotionalOffers: [{ startDate: iso(-day), endDate: iso(day), discountSetting: { discountPercentage: 50 } }] }] } },
            ],
          },
        },
      },
    },
  })
  const response = await freeGames(request('freegames'))
  const list = await response.json()
  assert.deepEqual(
    list.map((g: { name: string; startsAt: string | null }) => [g.name, g.startsAt !== null]),
    [['Now', false], ['Train Simulator Classic', false], ['Later', true], ['Mystery game', true]],
  )
  assert.equal(list[0].url, 'https://store.epicgames.com/p/now')
  assert.equal(list[0].regularPriceText, '₱1,099.00')
  assert.equal(list[1].endsAt, '2027-01-04T18:00:00.000Z')
  assert.equal(list[3].imageUrl, null)
  const seconds = Number(/max-age=(\d+)/.exec(response.headers.get('vercel-cdn-cache-control') ?? '')?.[1])
  assert.ok(seconds > 0 && seconds <= 3600)
  assert.equal(response.headers.get('vary'), 'X-Vercel-IP-Country')
})

test('freegames: one store failing still returns the other', async () => {
  mockFetch({ '/search/results/': { items: [] }, '/freeGamesPromotions': new Response('down', { status: 503 }) })
  assert.deepEqual(await (await freeGames(request('freegames'))).json(), [])
})

test('gamepass: coming and leaving lists with names, images and dates, shared for hours', async () => {
  const lists: Record<string, unknown> = {
    '095bda36-f5cd-43f2-9ee1-0a72f371fb96': [{ siglId: 'x', title: 'Coming to Game Pass' }, { id: '9NBFGKQLMV33' }, { id: '9PNODATE0001' }, { id: 'not an id' }, { id: '9MISSINGGAME' }],
    '393f05bf-e596-4ef6-9487-6d4fa0eab987': [{ siglId: 'y', title: 'Leaving soon' }, { id: '9NFZHXPSB473' }],
    'fdd9e2a7-0fee-49f6-ad69-4354098401ff': [{ siglId: 'z', title: 'All PC Games' }, { id: '9NFZHXPSB473' }, { id: '9PCATALOG001' }],
  }
  const product = (id: string, title: string, date: string) => ({
    ProductId: id,
    LocalizedProperties: [{ ProductTitle: title, Images: [{ ImagePurpose: 'BoxArt', Uri: '//img.test/box' }, { ImagePurpose: 'TitledHeroArt', Uri: '//img.test/hero' }] }],
    MarketProperties: [{ OriginalReleaseDate: date }],
  })
  globalThis.fetch = (async (input: string) => {
    const url = new URL(input)
    calls.push({ url })
    if (url.pathname === '/sigls/v2') return Response.json(lists[url.searchParams.get('id') ?? ''])
    return Response.json({
      Products: [
        product('9NBFGKQLMV33', 'House Flipper', '2027-01-07T00:00:00Z'),
        product('9NFZHXPSB473', 'Arkheron: Preview', '2026-11-27T15:00:00Z'),
        product('9PCATALOG001', 'Hollow Knight', '2017-02-24T00:00:00Z'),
        product('9PNODATE0001', 'Persona 6', '9998-12-30T00:00:00.0000000Z'),
      ],
    })
  }) as typeof fetch

  const response = await gamePass(request('gamepass'))
  const body = await response.json()
  assert.equal(body.market, 'US')
  assert.deepEqual(body.coming.map((g: { name: string }) => g.name), ['House Flipper', 'Persona 6'])
  assert.deepEqual(body.leaving.map((g: { name: string }) => g.name), ['Arkheron: Preview'])
  assert.equal(body.coming[0].imageUrl, 'https://img.test/hero?w=320&h=180&mode=crop')
  assert.equal(body.coming[0].url, 'https://www.xbox.com/en-US/games/store/house-flipper/9NBFGKQLMV33')
  assert.equal(body.leaving[0].url, 'https://www.xbox.com/en-US/games/store/arkheron-preview/9NFZHXPSB473')
  assert.equal(body.coming[0].releaseDate, '2027-01-07T00:00:00Z')
  // Microsoft's placeholder for an unknown date.
  assert.equal(body.coming.find((g: { name: string }) => g.name === 'Persona 6').releaseDate, null)
  // Both lists, then one store request for every game in them.
  const store = calls.filter((c) => c.url.pathname.includes('/products'))
  assert.equal(store.length, 1)
  assert.equal(store[0].url.searchParams.get('bigIds'), '9NBFGKQLMV33,9PNODATE0001,9MISSINGGAME,9NFZHXPSB473,9PCATALOG001')
  // The full list carries only what matching needs.
  assert.deepEqual(body.catalog, [
    { id: '9NFZHXPSB473', name: 'Arkheron: Preview', url: 'https://www.xbox.com/en-US/games/store/arkheron-preview/9NFZHXPSB473' },
    { id: '9PCATALOG001', name: 'Hollow Knight', url: 'https://www.xbox.com/en-US/games/store/hollow-knight/9PCATALOG001' },
  ])
  assert.match(response.headers.get('Vercel-CDN-Cache-Control') ?? '', /max-age=\d+/)
})

test('suggest: well-reviewed best sellers and upcoming games for one tag, without adult games, shared', async () => {
  const logo = (id: number) => ({ logo: `https://x.test/steam/apps/${id}/capsule.jpg` })
  globalThis.fetch = (async (input: string) => {
    const url = new URL(input)
    calls.push({ url })
    if (url.pathname === '/tagdata/populartags/english') return Response.json([{ tagid: 1754, name: 'MMORPG' }])
    if (url.pathname === '/search/results/') {
      return Response.json({ items: url.searchParams.get('filter') === 'topsellers' ? [logo(1), logo(2), logo(3), logo(4)] : [logo(5), logo(1)] })
    }
    const review = (score: number) => ({ summary_filtered: { review_count: 100, review_score: score, percent_positive: 90, review_score_label: 'Very Positive' } })
    return Response.json({
      response: {
        store_items: [
          { appid: 1, type: 0, name: 'Great MMO', reviews: review(8), best_purchase_option: { formatted_final_price: '₱500.00', discount_pct: 50 } },
          { appid: 2, type: 0, name: 'Mixed MMO', reviews: review(5) },
          { appid: 3, type: 0, name: 'Adult MMO', reviews: review(9), content_descriptorids: [3] },
          { appid: 4, type: 4, name: 'Some DLC', reviews: review(9) },
          { appid: 5, type: 0, name: 'Next MMO', release: { is_coming_soon: true, custom_release_date_message: 'Q2 2027' } },
        ],
      },
    })
  }) as typeof fetch

  const response = await suggest(request('suggest?tag=1754'))
  const body = await response.json()
  assert.equal(body.tagName, 'MMORPG')
  assert.deepEqual(
    body.games.map((g: { name: string; isComingSoon: boolean }) => [g.name, g.isComingSoon]),
    [['Great MMO', false], ['Next MMO', true]],
  )
  assert.deepEqual([body.games[0].priceText, body.games[0].discountPercent], ['₱500.00', 50])
  assert.equal(body.games[1].releaseDate, 'Q2 2027')
  assert.equal(calls.find((c) => c.url.pathname === '/search/results/')?.url.searchParams.get('tags'), '1754')
  assert.match(response.headers.get('Vercel-CDN-Cache-Control') ?? '', /max-age=\d+/)

  assert.equal((await suggest(request('suggest?tag=abc'))).status, 400)
  assert.equal((await suggest(request('suggest?tag=12095'))).status, 400)
})

test('freegames: GOG games that are 100% off, without always-free or adult games', async () => {
  const product = (id: string, title: string, final: string, base: string, tags: string[] = []) => ({
    id,
    title,
    coverHorizontal: `https://img.test/${id}.png`,
    storeLink: `https://www.gog.com/en/game/${id}`,
    price: { final: `$${final}`, base: `$${base}`, finalMoney: { amount: final }, baseMoney: { amount: base } },
    tags: tags.map((slug) => ({ slug })),
  })
  mockFetch({
    '/search/results/': { items: [] },
    '/v1/catalog': {
      products: [product('1', 'Given away', '0.00', '14.99'), product('2', 'Always free', '0.00', '0.00'), product('3', 'Adult', '0.00', '9.99', ['nsfw'])],
    },
  })
  const list = await (await freeGames(request('freegames'))).json()
  assert.deepEqual(list, [
    {
      id: 'gog-1',
      store: 'gog',
      appId: null,
      name: 'Given away',
      imageUrl: 'https://img.test/1.png',
      url: 'https://www.gog.com/en/game/1',
      regularPriceText: '$14.99',
      startsAt: null,
      endsAt: null,
      isMystery: false,
      reviews: null,
    },
  ])
  const gog = calls.find((c) => c.url.hostname === 'catalog.gog.com')!.url.searchParams
  assert.deepEqual([gog.get('price'), gog.get('discounted'), gog.get('countryCode')], ['between:0,0', 'eq:true', 'PH'])
})

test("freegames: GOG's homepage giveaway, with its end date, once even when the catalog also has it", async () => {
  const product = { id: '7', title: 'Memoria', slug: 'memoria', coverHorizontal: 'https://img.test/7.png', price: { base: '$19.99' }, tags: [] }
  mockFetch({
    '/search/results/': { items: [] },
    '/v1/pages/2f': {
      sections: [
        { sectionId: 'spot', sectionType: 'BIG_SPOT_V2_SECTION' },
        { sectionId: 'gift', sectionType: 'GIVEAWAY_SECTION' },
        { sectionId: 'old', sectionType: 'GIVEAWAY_SECTION' },
      ],
    },
    '/v1/pages/2f/sections/gift': { properties: { endDate: '2099-12-28T16:00:59.000+02:00', product } },
    '/v1/pages/2f/sections/old': { properties: { endDate: '2001-01-01T00:00:00.000Z', product: { ...product, id: '8' } } },
    '/v1/catalog': {
      products: [{ ...product, storeLink: 'https://www.gog.com/en/game/memoria', price: { base: '$19.99', finalMoney: { amount: '0' }, baseMoney: { amount: '19.99' } } }],
    },
  })
  const list = await (await freeGames(request('freegames'))).json()
  assert.deepEqual(list, [
    {
      id: 'gog-7',
      store: 'gog',
      appId: null,
      name: 'Memoria',
      imageUrl: 'https://img.test/7.png',
      url: 'https://www.gog.com/en/game/memoria',
      regularPriceText: '$19.99',
      startsAt: null,
      endsAt: '2099-12-28T14:00:59.000Z',
      isMystery: false,
      reviews: null,
    },
  ])
  // Only the homepage's giveaway sections are asked for.
  const asked = calls.filter((c) => c.url.hostname === 'sections.gog.com').map((c) => c.url.pathname)
  assert.deepEqual(asked.sort(), ['/v1/pages/2f', '/v1/pages/2f/sections/gift', '/v1/pages/2f/sections/old'])
})
