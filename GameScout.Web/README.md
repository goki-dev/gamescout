# GameScout.Web

The GameScout site: a React app in `src/` and the Vercel functions it calls in `api/`.

| Function | Does |
|---|---|
| `/api/wishlist?steamid=` | The user's public Steam wishlist |
| `/api/resolve?name=` | The Steam ID behind a custom profile address (steamcommunity.com/id/name) |
| `/api/profile?steamid=` | The user's Steam name and avatar |
| `/api/topsales` | Steam's best-selling games on sale |
| `/api/games?appids=` | Names, images, review scores and bundles from Steam; prices on Steam, GOG, Epic, Green Man Gaming and Fanatical from IsThereAnyDeal (ITAD), in one request |
| `/api/history?id=` | One game's Steam price history from ITAD |
| `/api/ids?appids=` | ITAD's game id for each Steam app id. Used by the Wishlist Lows extension |
| `/api/suggest` | Well-reviewed best sellers and upcoming games for one Steam tag, shared between visitors from the same country |
| `/api/gamepass` | Games coming to Xbox Game Pass and leaving it soon, from the US store, shared between visitors for 6 hours |
| `/api/freegames` | Games free to keep on Steam, Epic and GOG, shared between visitors for up to an hour |
| `/api/search?q=` | App ids of games on Steam that match, without DLC |

The server stores nothing, apart from temporary copies of public game data: price histories (see below), and each game's prices and details in Vercel's Runtime Cache, per country, until Steam's next price change. A visitor whose games someone from the same country already loaded that day gets them with no request to Steam or ITAD. The browser remembers the Steam ID, name and avatar, added, removed and reordered games, and keeps prices
until Steam's next daily update (10:05 AM Pacific).

Free loot shows games free to keep on Steam, Epic and GOG, and Epic's next ones. GOG's come from two places: games
100% off in its catalog, and the giveaway banner on its homepage, which has an end date. It's one of three shelves above the
list, a row of tiles that scrolls sideways, with Game Pass and Scout's picks on the other shelves. The board can be hidden;
it starts open on wide screens and closed on phones. Vercel shares the list between
visitors from the same country for up to an hour, so it costs Steam and Epic at most a few requests an hour, and ITAD none.

The chart icon on a card ("See price history") opens a chart of every Steam price change, with the best-ever deal marked. It
reuses the history the verdict already loaded, kept in memory during the visit, or Vercel's shared copy, so it adds no
ITAD requests.

Scout's picks suggests games from the tags most shared by your list's games, such as MMORPG. The browser picks the tags
and asks `/api/suggest` about one tag at a time, so the wishlist never leaves the browser. Suggestions use Steam's
prices and reviews and make no ITAD requests.

Vercel Web Analytics counts page views: the page address, referrer, country, browser and device, without cookies.
The Steam ID is never in the page address, so it isn't recorded.

The artwork at the top fades between six games, whatever is on the wishlist: the best-selling Legendary drop on Steam,
then five more best sellers on sale. Each shows the game's own title art, and games without any are skipped. To find the Legendary drop, the site checks top sales on sale one by one.
The other five need no price history, so they cost no ITAD requests. The browser keeps all six until Steam's next price
change.

Without a Steam ID, the page shows the top sales. Search waits until the visitor stops typing, then shows matching games
as cards. It doesn't add them to a list for now. Games that visitors added before December 2026 still show, and join the
wishlist when they add a Steam ID.

Profiles and top sales come from Steam pages that aren't documented, so they could change.

The form accepts a 17-digit Steam ID, a `/profiles/` link or a friend code (up to 10 digits), which the browser converts.

## Run locally

Create `.env.local` in this folder (Git ignores it):

```
ITAD_API_KEY=your-key
```

Then, with Node 22.18 or newer:

```
npm install
npm run dev
```

`npm test` runs the tests.

## Saving ITAD requests

ITAD allows 1,000 requests per 5 minutes by default, shared by every visitor. Prices for the whole wishlist take a few
requests, but price history takes one per game, so verdicts load 10 games at a time as the user scrolls. Sorting by
rarity works the same way: it starts from the biggest discounts, and each game is sorted in with everything loaded so
far once verdicts stop arriving for a moment, and cards slide to their new places. Re-sorting uses the verdicts
already in the browser, so it makes no ITAD requests.

Price histories are shared between visitors. Vercel's cache keeps each `/api/history` answer until Steam's next price
change, with a separate copy for each country (`shared` in `api/_lib/handler.js`). Errors aren't kept, and a new deployment
starts with an empty cache. To check it, open a history request in the browser's network tools: `x-vercel-cache` is `HIT`
when the copy was used.

When ITAD or Steam answers 429 (too many requests), the site says it's busy and retries only what failed, waiting
about 15 seconds at first and up to 2 minutes, for a bit over 5 minutes in all (`src/lib/retry.ts`).

## Deploy on Vercel

1. Import the repository and set **Root Directory** to `GameScout.Web`.
2. Add the environment variable `ITAD_API_KEY`. Don't start the name with `VITE_`: that would publish the key.

Prices use the visitor's country, which Vercel detects, and the Philippines when it can't.

## The Wishlist Lows extension

The [Wishlist Lows](https://github.com/goki-dev/steam-wishlist-lows) browser extension uses these functions too, so it
shares the cached price histories with GameScout. Its background script calls `/api/ids` once per new game, then
`/api/history` for each game on sale, at most once a day.

- **Key:** for now the extension shares `ITAD_API_KEY` with the site. Its requests carry
  `X-GameScout-App: wishlist-lows`, so they can be given their own key later. Chrome sends no `Origin` header from an
  extension's background script, so that header is the only way to tell them apart.
- **Cache:** a history the extension asks for is served from Vercel's cache when someone already asked for it since
  Steam's last price change. Otherwise the function runs, asks ITAD, and caches it for everyone.
- **No CORS headers:** the extension calls from its background script, which its host permission allows. The site's
  pages never see the answers.
- **Country:** the same as for site visitors, from the user's IP address.
