# GameScout

> **New version in progress.** The website no longer needs the API or the database: it runs on Vercel and keeps its
> data in the browser. See [GameScout.Web](GameScout.Web/README.md). The API, Docker and deployment sections below
> describe the old version and will go once the new one is confirmed working.

GameScout is a web application that helps users monitor Steam game prices and determine whether a current sale is worth buying.

The application tracks wishlist games, compares historical pricing, and provides insights such as:

- All-time lowest price
- Lowest price in the last 6 months
- Lowest price in the last 12 months
- Buy recommendations
- Steam store links

---

## Tech Stack

### Frontend

- React
- Vite
- TypeScript
- Tailwind CSS
- TanStack Query

### Backend

- ASP.NET Core 10 Web API
- Entity Framework Core
- PostgreSQL

---

## Architecture

Layered Architecture

Controller
→ Service
→ Repository
→ PostgreSQL

---

## Features

### Version 1 (done)

- [x] Steam game search
- [x] Wishlist management
- [x] Drag-and-drop ordering
- [x] Current pricing, discounts, sale end dates and bundle deals
- [x] Historical price insights and buy verdicts
- [x] Price history import from IsThereAnyDeal
- [x] Background price refresh every 6 hours
- [x] Docker image and CI

### Next

See the [roadmap](docs/ROADMAP.md): price history charts, Steam login, Steam wishlist import, Discord notifications, then buy score, dashboard, multiple wishlists and email notifications.

### Verdicts

| Badge | Verdict | Meaning |
| --- | --- | --- |
| Legendary drop | `BuyNow` | On sale at the lowest price ever. |
| Vendor price | `NeverDiscounted` | Full price, and it has never sold for less. No sale to wait for yet. |
| Rare drop | `GoodDeal` | Cheapest in 12 months, but it has been cheaper before. |
| Save your gold | `Wait` | It has been cheaper in the last 12 months. |
| Scouting… | `NotEnoughData` | Less than 30 days of price history. See [Price history](#price-history). |
| Free loot | `Free` | Free to play. |
| Off the shelves | `Unavailable` | Steam isn't selling it right now. |

---

## Getting Started

### Prerequisites

- .NET 10 SDK
- Node.js 24
- PostgreSQL 17 (or any recent version)
- An [IsThereAnyDeal API key](https://isthereanydeal.com/apps/my/) (optional, imports past prices)

### Clone

```
git clone https://github.com/goki-dev/GameScout.git
cd GameScout
```

### Configure (one time)

Secrets live in .NET user secrets, never in the repo:

```
dotnet user-secrets set "ConnectionStrings:GameScout" "Host=localhost;Port=5432;Database=gamescout;Username=postgres;Password=..." --project GameScout.Api
dotnet user-secrets set "IsThereAnyDeal:ApiKey" "<your key>" --project GameScout.Api
```

### Price history

Verdicts need at least 30 days of price history. There are two sources:

- **IsThereAnyDeal (recommended).** With an API key, adding a game imports its full Steam price history, so verdicts work right away. The key is free.
- **GameScout's own snapshots.** Without a key, GameScout only knows the prices it has seen itself, so every new game shows "Scouting…" for its first 30 days.

### Region

Prices come from the Philippine Steam store (`Steam:CountryCode` = `ph`, prices in ₱). Decide on the region before collecting real data: history is kept per currency, so switching region later starts a new history in the new currency. With an IsThereAnyDeal key, the full history in the new currency is imported again within 12 hours.

The database and its tables are created automatically on first start.

### Run (two terminals)

```
dotnet run --project GameScout.Api          # API on http://localhost:5025
cd GameScout.Web && npm install && npm run dev   # website on http://localhost:5173
```

Open http://localhost:5173. The Vite dev server forwards `/api` calls to the API.

### Test

```
dotnet test GameScout.Tests
cd GameScout.Web && npm run lint && npm run build
```

---

## Deploying

The app ships as one Docker container: the API serves the built website from the same address, so there is no CORS setup.

```
docker build -t gamescout .
docker run -p 8080:8080 -e DATABASE_URL=postgres://user:pass@host:5432/gamescout gamescout
```

### Settings (environment variables)

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes, or the next one | Postgres URL as given by Render, Railway, Neon, etc. `?sslmode=require` is honoured. |
| `ConnectionStrings__GameScout` | Alternative | Npgsql connection string; wins over `DATABASE_URL` if both are set. |
| `IsThereAnyDeal__ApiKey` | No | Imports price history. Without it, history builds up from GameScout's own snapshots. |
| `PORT` | No | Port to listen on. Most hosts set this for you; defaults to 8080 in the container. |
| `Steam__CountryCode` | No | Store region for prices (default `ph`). See [Region](#region). |
| `PriceRefresh__Enabled` | No | Background price refresh every 6 hours (default `true`). |
| `Database__MigrateOnStartup` | No | Apply database migrations at startup (default `true`). |

### Health check

`GET /health` returns 200 when the app can reach the database, and 503 when it can't. Point the host's health check at it.

### CI

GitHub Actions ([.github/workflows/ci.yml](.github/workflows/ci.yml)) runs the API tests, lints and builds the website, and builds the Docker image on every pull request and push to `main`.

---

## Roadmap

The plan for what comes next (free hosting, price-history chart, Steam login, wishlist import, Discord alerts) is in [docs/ROADMAP.md](docs/ROADMAP.md). Read it before making design decisions or starting new features.

---

## Project Status

🚧 In Development