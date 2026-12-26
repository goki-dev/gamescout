# GameScout: notes for Claude

GameScout is a React site with small Vercel functions, all in `GameScout.Web`. It's live: merging to `main` deploys it.

## Read first

- [docs/ROADMAP.md](docs/ROADMAP.md): the plan, decisions and ground rules. Follow its phases one at a time.
- [GameScout.Web/README.md](GameScout.Web/README.md): the functions in `api/` and how to run the site.
- `gamescout-handoff.md` in the repo root, if it exists: the owner's notes from the last session. Git ignores it.

If any of these disagree with the code, trust the code, point out the difference and propose a fix.

## Rules

- **The server stores nothing.** No database, and no user or game data in the repo or in secrets. The one exception is Vercel's cache, which shares public price histories until Steam's next price change. Ask before sharing anything else, and never share anything about a user.
- **Works for anyone.** Never hard-code a Steam ID.
- **The ITAD keys** go only in `GameScout.Web/.env.local` and Vercel's environment variables, as `ITAD_API_KEY` for the site and `ITAD_EXTENSION_KEY` for the Wishlist Lows extension. Never log them, commit them, or give them names starting with `VITE_`. Each app uses only its own key (`api/_lib/itadKey.js`).
- **Keep it free.** Ask before adding anything that needs a credit card.
- **One step at a time.** Work on a branch, open a pull request, and ask before merging.
- **Follow SOLID principles** in every change:
  - One job per file or function. Split a file when it starts doing a second job, rather than adding to it.
  - Add a store, verdict or shelf by adding code, not by editing a chain of `if`s. Verdict looks and behavior live in
    `VERDICTS` in `src/lib/verdicts.ts`; Free loot stores are one file each in `api/_lib`, joined in `api/freegames.js`.
  - Components and functions ask only for the fields they use.
  - Go through the shared seams: `http.js` and `src/api/client.ts` for the network, `src/lib/storage.ts` for the
    browser's storage.
- Before each pull request, run `npm run lint`, `npm test` and `npm run build` in `GameScout.Web`. CI runs the same checks.

## Easy to get wrong

- Raise `VERSION` in `src/lib/priceCache.ts` whenever the saved data or the verdict rules change. Otherwise browsers keep showing old verdicts until Steam's next daily price change.
- Keep `[overflow-anchor:none]` in `GameList.tsx`. Without it, the browser keeps the skeletons in view and the whole list loads by itself.
- `/api/topsales` leaves out Steam's `ignore_preferences` option on purpose: adding it brings in adult-only games.
- The Steam profile XML behind `/api/profile` includes personal details. Return only the name and avatar.
- ITAD's API key and client secret are different. Using the secret gives a 403 error.
- Private and empty Steam wishlists look the same. **Game details** must be Public on Steam.
