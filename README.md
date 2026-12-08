# GameScout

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

### Version 1

- Steam game search
- Wishlist management
- Drag-and-drop ordering
- Current pricing
- Discount information
- Historical price insights

### Version 2

- Steam Login
- Multiple wishlists
- Email notifications
- Discord notifications
- Price history charts
- Buy score
- Dashboard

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
| `Steam__CountryCode` | No | Store region for prices (default `us`). |
| `PriceRefresh__Enabled` | No | Background price refresh every 6 hours (default `true`). |
| `Database__MigrateOnStartup` | No | Apply database migrations at startup (default `true`). |

### Health check

`GET /health` returns 200 when the app can reach the database, and 503 when it can't. Point the host's health check at it.

### CI

GitHub Actions ([.github/workflows/ci.yml](.github/workflows/ci.yml)) runs the API tests, lints and builds the website, and builds the Docker image on every pull request and push to `main`.

---

## Project Status

🚧 In Development