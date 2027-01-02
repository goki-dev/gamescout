# GameScout: notes for Claude

GameScout is a React site with small Vercel functions, all in `GameScout.Web`. It's live: merging to `main` deploys it.

## Read first

- [docs/ROADMAP.md](docs/ROADMAP.md): the plan, decisions and ground rules. Follow its phases one at a time.
- [GameScout.Web/README.md](GameScout.Web/README.md): the functions in `api/` and how to run the site.
- [docs/MODULES.md](docs/MODULES.md): diagrams of which file uses which. Update them when a change adds, removes or rewires a file.
- `gamescout-handoff.md` in the repo root, if it exists: the owner's notes from the last session. Git ignores it.

If any of these disagree with the code, trust the code, point out the difference and propose a fix.

## Rules

- **The server stores nothing.** No database, and no user or game data in the repo or in secrets. The one exception is Vercel's caches, which share public game data until Steam's next price change: price histories in the CDN cache, and each game's prices and details in the Runtime Cache (`api/_lib/sharedGames.js`). Ask before sharing anything else, and never share anything about a user.
- **Works for anyone.** Never hard-code a Steam ID.
- **The ITAD key** goes only in `GameScout.Web/.env.local` and Vercel's environment variables, as `ITAD_API_KEY`. Never log it, commit it, or give it a name starting with `VITE_`.
- **Keep it free.** Ask before adding anything that needs a credit card.
- **One step at a time.** Work on a branch, open a pull request, and ask before merging.
- **Follow SOLID principles** in every change:
  - One job per file or function. Split a file when it starts doing a second job, rather than adding to it.
  - Add a store, verdict, sort or shelf by adding code, not by editing a chain of `if`s:
    - Verdicts: how each looks in `VERDICTS` (`src/lib/verdicts.ts`), when it applies in `VERDICT_RULES`
      (`src/lib/verdictRules.ts`). The price-history math is in `src/lib/dealHistory.ts`.
    - Sorts: one row each in `SORTS` (`src/lib/sorts.ts`).
    - Loot board shelves: one file each in `src/components/shelves`, listed in `SHELVES`.
    - Free loot stores: one file each in `api/_lib`, listed in `GIVEAWAY_SOURCES` (`api/_lib/giveaways.js`).
  - Components and functions ask only for the fields they use.
  - Go through the shared seams: `api/_lib/http.js` for the server's outside requests, `src/api/client.ts` for the
    browser's, `src/api/queries.ts` for TanStack Query options, `src/lib/storage.ts` for the browser's storage. Server
    functions are wrapped in `handler` (`api/_lib/handler.js`) and read their input with `api/_lib/params.js`.
- Before each pull request, run `npm run lint`, `npm test` and `npm run build` in `GameScout.Web`. CI runs the same checks.

## Easy to get wrong

- Raise `RECORD_VERSION` in `api/_lib/sharedGames.js` whenever the game record (`api/_lib/gameRecord.js`) changes. The Runtime Cache keeps entries across deployments, so visitors would get the old shape until Steam's next price change.
- Raise `VERSION` in `src/lib/priceCache.ts` whenever the saved data or the verdict rules change. Otherwise browsers keep showing old verdicts until Steam's next daily price change.
- Keep `[overflow-anchor:none]` in `GameList.tsx`. Without it, the browser keeps the skeletons in view and the whole list loads by itself.
- `/api/ids` and `/api/history` are also used by the Wishlist Lows extension. `tests/extension.test.ts` pins what it reads.
- `/api/topsales` leaves out Steam's `ignore_preferences` option on purpose: adding it brings in adult-only games.
- The Steam profile XML behind `/api/profile` includes personal details. Return only the name and avatar.
- ITAD's API key and client secret are different. Using the secret gives a 403 error.
- Private and empty Steam wishlists look the same. **Game details** must be Public on Steam.
