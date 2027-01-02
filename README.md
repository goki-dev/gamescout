<p align="center"><img src="docs/brand/gamescout-logo.png" alt="GameScout" width="420"></p>

Don't pay full price for your backlog. Add your Steam ID or friend code, and GameScout shows your wishlist with current prices, the biggest discount ever, the last sale, and a verdict for each game.

Your Steam **Game details** must be set to Public.

![Top sales with their verdicts](docs/screenshots/verdicts.jpg)

| Price history and other stores | Compact view |
|---|---|
| ![A game's price history and today's prices in other stores](docs/screenshots/price-history.jpg) | ![The compact view](docs/screenshots/compact.jpg) |

## Features

- Loads your Steam wishlist from your Steam ID, with your Steam name and avatar
- Shows Steam's best-selling games on sale when there's no Steam ID
- Current prices, discounts, sale end dates and bundle deals
- Price history and buy verdicts
- Steam game search with the same cards and verdicts
- Removing and reordering games (saved in your browser)

### Verdicts

Verdicts compare discount percentages, not prices, because regional prices move with exchange rates.

| Badge | Meaning |
| --- | --- |
| Legendary drop | Its biggest discount ever, however big. |
| Epic drop | A sale that ties its record discount, without beating it. |
| Vendor price | Full price, and it has never been on sale. No sale to wait for yet. |
| Rare drop | Biggest discount in 12 months, but a bigger one ran before that. |
| Save your gold | A bigger discount ran in the last 12 months. |
| Scouting… | Less than 30 days of price history. |
| Free loot | Free to play. |
| Off the shelves | No current Steam price found. |
| No verdict | The price history didn't load. Reload the page to try again. |

## Tech stack

- React, TypeScript, Vite, Tailwind CSS and TanStack Query
- Vercel functions
- Data from Steam and [IsThereAnyDeal](https://isthereanydeal.com)

There is no database. Your Steam ID, name, wishlist changes and prices stay in your browser.

## Run and deploy

See [GameScout.Web/README.md](GameScout.Web/README.md).

## Roadmap

See [docs/ROADMAP.md](docs/ROADMAP.md).

## How the code fits together

[docs/MODULES.md](docs/MODULES.md) has diagrams of the site, the server functions and which file uses which.

## Brand

The logo, icon and screenshots are in `docs/brand` and `docs/screenshots`. `gamescout-logo.svg` is for dark backgrounds,
`gamescout-logo-dark.svg` for light ones. The app icons and the link preview (`social.png`) are in `GameScout.Web/public`.

