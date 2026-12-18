# GameScout

Know when a Steam sale is actually worth it. Add your Steam ID or friend code, and GameScout shows your wishlist with current prices, all-time and 6-month lows, and a verdict for each game.

Your Steam **Game details** must be set to Public.

## Features

- Loads your Steam wishlist from your Steam ID, with your Steam name and avatar
- Shows Steam's best-selling games on sale when there's no Steam ID
- Current prices, discounts, sale end dates and bundle deals
- Price history and buy verdicts
- Steam game search with the same cards and verdicts
- Removing and reordering games (saved in your browser)

### Verdicts

| Badge | Meaning |
| --- | --- |
| Legendary drop | A new record low, at least 50% off. |
| Epic drop | Any other sale at the lowest price ever, such as a repeat of an earlier low. |
| Vendor price | Full price, and it has never sold for less. No sale to wait for yet. |
| Rare drop | Cheapest in 12 months, but it has been cheaper before. |
| Save your gold | It has been cheaper in the last 12 months. |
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
