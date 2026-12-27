# GameScout roadmap

The plan for GameScout, written for me and for coding agents. Work **one phase at a time**: finish it, run the checks, summarize what changed, and stop for review before the next one.

This replaces the earlier plan (ASP.NET API on Render, Neon Postgres, a scheduled GitHub Actions refresh), changed on 17 December 2026. The old version is in this file's Git history.

## What GameScout is

A website that shows a Steam wishlist and says whether each sale is worth buying, based on price history: the biggest discount ever, the last sale, plus a verdict. Anyone can use it by adding their Steam ID. Without one, it shows Steam's top sales.

## How it works

```
Browser ── Steam ID ──> Vercel function ──> Steam   wishlist, profile, names, images, bundles, search, top sales
        <── results ──                 ──> ITAD    current prices and price history
```

| Piece | Where | Notes |
| --- | --- | --- |
| Website | Vercel | React app in `GameScout.Web/src` |
| Functions | Vercel | Plain JavaScript in `GameScout.Web/api` |
| User data | The visitor's browser | Steam ID, name and avatar, and added, removed and reordered games |
| Prices and verdicts | The visitor's browser | Kept until 10:05 AM Pacific, just after Steam's daily price change |
| Code and CI | GitHub | Vercel deploys through its GitHub connection |

### Decisions, and why

- **The server stores nothing.** No database, and no user or game data in the repo. ITAD already keeps the price history. The one exception: Vercel's cache keeps each game's public price history until Steam's next price change, so visitors share it. Nothing about a user is ever shared.
- **Functions are needed** because Steam blocks calls from other websites' pages and the ITAD key must stay secret. GitHub Pages can't run them, and GitHub Actions can't answer a visitor.
- **Prices come from ITAD, wishlists from Steam.** ITAD doesn't accept Steam IDs. Taking current prices and history from one source keeps them in the same currency.
- **No Steam login yet.** GameScout only reads public wishlists, so a Steam ID is enough.
- **Prices follow the visitor's country**, and the Philippines when it's unknown.
- **Profiles and top sales come from undocumented Steam pages**, which need no API key but could change. The rest of the site works without them.

### Limits to remember

- Wishlists only load when **Game details** is Public on Steam. Private and empty wishlists look the same.
- ITAD allows 1,000 requests per 5 minutes by default, shared by every visitor. History takes one request per game, unless Vercel already has a copy for that country.
- Changes made in GameScout stay in that browser and don't change the Steam wishlist.
- Vercel's free plan is for non-commercial use.

## Ground rules

- Never commit secrets. The ITAD key goes in `.env.local` locally and in Vercel's environment variables. Never give it a name starting with `VITE_`, which would publish it.
- Check all input in the functions, and never return or log the key.
- Keep pure logic in `src/lib` and test it in `tests`.
- Before finishing a phase, run in `GameScout.Web`: `npm run lint`, `npm run build`, `npm test`.
- If this file and the code disagree, trust the code, say so and propose a fix.
- Keep everything free. Ask before adding a service that needs a credit card.

## Phases

### Phase 1: Vercel version (done)

- [x] Enter a Steam ID and load the wishlist
- [x] Prices, history and verdicts from ITAD
- [x] Prices kept in the browser until Steam's next daily update
- [x] Search, add, remove and reorder
- [x] Try it locally with a real Steam ID and ITAD key, and check that prices are in pesos
- [x] Deploy to Vercel and confirm the live site works

### Phase 2: Remove the old version (done)

- [x] Delete the ASP.NET API, its tests and the Docker and .NET tool files
- [x] Remove the API and Docker jobs from CI
- [x] Rewrite the main README for the new version

### Phase 3: Easier ways to find your wishlist

- [x] Show the avatar and name in the top right, where the Steam ID is added, changed or removed. There's no login page.
- [x] Without a Steam ID, show Steam's top sales
- [x] Search shows matching games as cards
- [ ] Bring back adding games from search. It was removed in December 2026; games added before then still show.
- [x] Remove "Refresh prices". Prices update by themselves after Steam's daily change.
- [x] Accept custom profile names (`/id/name`). Steam's profile page gives the Steam ID, so no Steam key is needed.

Steam has no official search by display name, so that isn't planned.

- [x] Show artwork of the top Legendary drop on Steam behind the header
- [x] Fade to five more top sellers on sale, with their titles
- [x] Show Steam review ratings on cards
- [x] Number the top sales by best-seller rank
- [x] Show games free to keep on Steam and Epic (Free loot)
- [x] Count page views with Vercel Web Analytics

The star background from December 2026 is kept on the branch `parked/space-background`.

### Next: Handle the ITAD limit

- [x] Retry by itself when ITAD limits requests, with a message while waiting
- [x] Share price histories between visitors from the same country until Steam's next price change
- [ ] Limit requests per IP with a Vercel firewall rule (set in the dashboard, not the code): about 150 requests a
      minute to `/api/games` and `/api/history`. Hobby projects get one rate-limiting rule. Check it needs no card.
- [ ] Let Vercel share `/api/games` answers between visitors from the same country, so a repeated request skips ITAD

### Later: Share the backend with the Wishlist Lows extension

When the browser extension is built, it uses GameScout's functions instead of its own, so both share one cache of
price histories. A history fetched for a GameScout visitor is ready for an extension user, and the other way round.

- [x] Let the extension call the functions. It calls from its background script, which its host permission allows,
      so no CORS headers are needed. It uses `/api/ids` and `/api/history`.
- [x] Keep the shared cache to public price histories. Nothing about users goes in it.
- [x] For now the extension uses GameScout's key (decided Dec 2026). Its requests carry
      `X-GameScout-App: wishlist-lows`, since Chrome sends no `Origin` header from an extension's background script.
- [ ] Watch the key's usage on ITAD now that both apps use it.
- [ ] If usage grows, give the extension its own key: register it as its own app on ITAD, describing the setup (two
      apps, separate keys, one shared cache of public price histories), add the key to Vercel as
      `ITAD_EXTENSION_KEY`, and pick the key by the `X-GameScout-App` header. Neither app borrows the other's key.
- [ ] If the apps still run short, ask ITAD for a higher limit, describing both apps and the caching.

### Phase 4: Price history chart

- [x] Step-line chart of a game's price, with the best-ever deal marked
- [x] Load it only when opened. `/api/history` already returns the data, and the verdict already asked for it, so
      Vercel's shared copy answers: no new ITAD request. Keep each history in memory during a visit so reopening a
      chart asks nothing at all.
- [x] Include a text summary for screen readers

### Phase 5: Shelves above the wishlist

Three extras: Free loot, what's coming to Game Pass, and suggestions. The wishlist stays the main focus, so none of them
pushes it down the page or opens by itself.

**Where they go**

- [x] ~~A side panel beside the list~~ Replaced by one row of shelves above the list, with no heading: tabs for Free loot, Game Pass
      and Scout's picks, and a row of tiles that scrolls sideways. The wishlist keeps the full width.
- [x] Search moves into the header, so nothing sits over the art
- [x] The board can be hidden, and remembers it. Open by default on wide screens, closed on phones.

**Epic and Free loot: better placement**

- [x] Move Free loot from above the list into the side panel, as compact rows: small image, name, store and "Ends in 22h"
- [x] Keep upcoming and mystery games at the end of the section, dimmed
- [x] GOG giveaways: games 100% off in GOG's public catalog (no end date given), and the giveaway on GOG's homepage,
      read from its page-sections API with its end date. Homepage giveaways keep their price in the catalog, so the
      first check alone missed Memoria in December 2026.

**Xbox Game Pass**

- [x] `/api/gamepass`: Microsoft's "Coming to Game Pass" and "Leaving soon" lists, then Microsoft's store for names,
      images and dates. No key. Shared between visitors for 6 hours.
- [x] They return nothing for the Philippines store, so use the US store and say so in the section
- [x] The dates are each game's release date, which isn't always the day it joins Game Pass. Label them "Out" rather
      than "Joins".
- [x] A small "On Game Pass", "Coming to Game Pass" or "Leaving Game Pass" tag on wishlist cards, so a subscriber can wait instead of buying. Xbox and Steam
      don't share game IDs, so match on the name and only when it's an exact match.
- [x] Decided: a shelf above the list, not a side panel or a page of its own

**Scout's picks: suggestions from the wishlist's tags**

- [x] Ask Steam for each wishlist game's tags in the request GameScout already makes, so it costs nothing extra
- [x] In the browser, find the 2 or 3 tags that appear most, skipping broad ones like Indie or Singleplayer
- [x] `/api/suggest?tag=`: Steam's top sellers and popular upcoming games for one tag. It's about a tag, not a person,
      so Vercel shares it between visitors until Steam's next price change. The wishlist never leaves the browser.
- [x] Show up to 6 per tag, leave out games already on the wishlist, and only Very Positive or better
- [x] No verdicts in suggestions, so they cost no ITAD requests

**Order:** one pull request each, in this order: side panel and Free loot, then Game Pass, then suggestions.

### Phase 6: Steam login (optional)

Saves people from finding their Steam ID, but doesn't open private wishlists. Steam uses OpenID 2.0: a function must confirm each reply with Steam, accept only replies meant for this site, and use each one once.

### Later: needs a database, ask first

These don't fit "the server stores nothing", so each needs a new decision:

- **Discord or email alerts:** need saved settings and a scheduled job.
- **Wishlists synced between devices:** need Steam login and saved wishlists.

### Prices in other stores (done)

- [x] Ask ITAD for GOG, Epic, Green Man Gaming and Fanatical in the same prices request as Steam, so it costs no extra
      requests. Verdicts still use Steam's history only.
- [x] Cards and rows: "Cheaper: ₱650.50 on Green Man Gaming" when another store in Steam's currency beats Steam.
- [x] The price history window lists today's price in every store, with what you get (Steam key, DRM-free, Epic).

### Other ideas

- Buy score
- Dashboard of the best deals and sales ending soon
- A region picker
