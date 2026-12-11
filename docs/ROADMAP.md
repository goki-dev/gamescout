# GameScout — Roadmap Prompt (Free Hosting Edition)

> Paste this whole file into your coding agent (e.g. Claude Code) at the root of the `goki-dev/gamescout` repo.
> Work **one phase at a time**. Finish a phase, run its checks, summarize what changed, and **stop for my review** before starting the next.

---

## 0. Role and ground rules

You are working on **GameScout**, my personal project. Read the repo before changing anything. For every phase:

- Keep the existing architecture: **Controller → Service → Repository → EF Core/Postgres**, with interfaces in `Interfaces/`, DTOs in `DTOs/`, and pure logic in `Helpers/` (unit tested).
- Keep the existing code style: file-scoped namespaces, primary constructors, `TimeProvider` for time (never `DateTime.UtcNow`), `CancellationToken` everywhere, RFC 7807 errors via `ExceptionHandlingMiddleware` and the exceptions in `Helpers/Exceptions.cs`.
- Add an EF migration for every schema change (`dotnet ef migrations add <Name> --project GameScout.Api`). Never edit old migrations.
- Never commit secrets. Connection strings, the ITAD key, the Steam Web API key, admin keys and Discord webhook URLs go in user-secrets locally and in environment variables or GitHub/Render/Vercel secrets in production.
- Add or extend tests in `GameScout.Tests` for new pure logic and parsing.
- At the end of each phase: `dotnet build`, `dotnet test`, `cd GameScout.Web && npm run build && npm run lint`. Then give a short summary: what changed, files touched, anything I must do by hand (accounts, secrets, dashboard settings), and open questions.
- If something here conflicts with what the code actually does, trust the code, tell me, and propose an adjustment rather than forcing the plan.
- Where I mark something **(verify)**, check the current official docs before relying on it. Third-party APIs and free tiers change.

---

## 1. Project context

### What GameScout is
A web app that tracks Steam games on my wishlist and tells me whether a current sale is actually worth buying, based on price history (SteamDB-style: all-time low, lowest in 12 months, lowest in 6 months). The original vision is "log in with Steam, pull my wishlist, see what's on sale and whether it's a good buy."

I live in the **Philippines**, so the Steam store region that matters to me is `ph` (PHP, ₱).

### Current state (V1 is essentially complete)
**Backend — `GameScout.Api` (ASP.NET Core 10, EF Core 10, Npgsql, PostgreSQL)**
- Endpoints:
  - `GET /api/games/search?q=`
  - `GET /api/games/{appId}`
  - `GET /api/insights/{appId}`
  - `GET /api/prices/{appId}/history`
  - `GET/POST /api/wishlist`, `DELETE /api/wishlist/{appId}`, `PUT /api/wishlist/order`, `POST /api/wishlist/refresh`
- Entities:
  - `Game`: Steam app with current price, discount, sale end, best bundle deal, ITAD id/sync time.
  - `WishlistItem`: `GameId`, `Position`, `AddedAt`. Has a **unique index on `GameId` alone**, which assumes a single global wishlist and no users.
  - `PriceHistory`: price, regular price, discount, currency, `RecordedAt`, `Source` = `Steam` | `IsThereAnyDeal`.
- External clients:
  - `SteamStoreClient`: store search; `appdetails` (single, plus batched with `filters=price_overview`); `IStoreBrowseService/GetItems` for bundles and sale end dates.
  - `ItadClient`: IsThereAnyDeal v2 lookup and Steam-only price history. Optional; enabled only when an API key is set.
- `PriceService`:
  - Applies Steam prices.
  - `RecordSnapshotIfDue` records a snapshot when the price changes or after `SnapshotMinIntervalHours` (20h).
  - `BackfillHistoryAsync` imports ITAD history, re-syncing at most every 12h.
- `PriceInsightCalculator` (pure, 11 xUnit tests): lows per window and a verdict: `BuyNow`, `GoodDeal`, `Wait`, `NotEnoughData` (under 30 days of history), `Free`, `Unavailable`.
- `PriceRefreshBackgroundService`: an in-process `PeriodicTimer` that refreshes wishlist prices every 6h.
- Config:
  - `Steam:CountryCode` (currently `us`)
  - `PriceRefresh:{Enabled, IntervalHours, SnapshotMinIntervalHours}`
  - `IsThereAnyDeal:ApiKey`
  - connection string `ConnectionStrings:GameScout` (user-secrets)
- Migrations are applied automatically **only in Development**. Production calls `UseHttpsRedirection()`.

**Frontend — `GameScout.Web` (React 19, Vite, TypeScript, Tailwind 4, TanStack Query, dnd-kit)**
- Search panel, wishlist in card or compact-row view, sorting, drag-to-reorder (custom order only), optimistic remove and reorder, a "Refresh prices" button.
- Gamer-style verdict badges in `VerdictBadge.tsx`: BuyNow = "Legendary drop", GoodDeal = "Rare drop", Wait = "Save your gold", NotEnoughData = "Scouting…", Free = "Free loot", Unavailable = "Off the shelves".
- Vite dev server proxies `/api` → `http://localhost:5025`, so there is no CORS setup.
- `api/client.ts` does **not** call the price-history or insights endpoints yet.

**Repo:** no CI, no Dockerfile, and the README doesn't explain setup (Postgres, user-secrets, ITAD key, running the web app).

### Known issues found in review
1. **The region defaults to `us`.** Prices, history and the ITAD import all follow `Steam:CountryCode`. Changing it later splits history by currency, so decide now.
2. **A misleading verdict.** A game that has never been discounted, sitting at full price, gets `BuyNow` ("Legendary drop") because current price = all-time low.
3. **Without an ITAD key, every new game shows "Scouting…" for 30 days.** This isn't documented.
4. **Concurrency:**
   - The manual refresh and the background refresh can overlap and record duplicate snapshots.
   - Two simultaneous requests that create the same new `Game` hit the unique index on `SteamAppId` and return a 500.
5. **Tests cover only the calculator.** The Steam and ITAD JSON parsing (undocumented, fragile APIs) has no tests.

---

## 2. Hosting decision (the constraint that shapes everything)

**Requirement: host it online for $0.**

| Piece | Choice | Reasoning |
|---|---|---|
| Frontend | **Vercel (Hobby)** | Serves the Vite build for free. Crucially, a `vercel.json` **rewrite can proxy `/api/*` to the API**, so the browser sees one origin, exactly like the dev proxy. That means no CORS, and once Steam login exists, the session cookie is **first-party**. GitHub Pages can't proxy, so cookies would be cross-site, and it needs a 404.html hack for SPA routing. Hobby is non-commercial only, which is fine for this project. |
| API | **Render free web service (Docker)** | Vercel can't run ASP.NET Core. Render runs a Docker image for free with no card. Trade-offs: **it sleeps after 15 minutes without traffic, takes about 1 minute to wake**, has 512 MB RAM and 0.1 CPU, 750 instance hours a month, and an ephemeral filesystem. Alternative if Render becomes a problem: Koyeb's single free instance (sleeps after 1h idle). Not Azure F1 (60 CPU min/day) and not Fly.io (no free tier any more). |
| Database | **Neon free Postgres** | **Not Render's free Postgres: it expires after 30 days**, and losing price history defeats the whole app. Neon free: 1 GB storage per project, 100 CU-hours a month, scales to zero after 5 minutes idle and wakes in a few hundred ms. Price-history rows are tiny, so 1 GB lasts a long time. Requires SSL (`SSL Mode=Require`). |
| Scheduled refresh, CI, deploy | **GitHub Actions** | Free for public repos and supports `schedule: cron`. Caveat **(verify)**: GitHub disables scheduled workflows in public repos after about 60 days without repo activity. |

### How hosting changes the design
- **The in-process background refresh stops working.** `PriceRefreshBackgroundService` only runs while the Render process is awake, and it sleeps after 15 minutes idle. Price history would stop growing whenever nobody visits. → Move the refresh into a **run-once job** triggered by GitHub Actions on a schedule, connecting straight to Neon. It doesn't depend on Render being awake.
- **The concurrency guard must work across machines.** The scheduled job (Actions runner), the Refresh button (Render) and deploys can overlap. An in-memory lock is useless. → Use a **Postgres advisory lock**.
- **No auth means anyone can edit my wishlist once it's public.** → Protect write endpoints with a temporary admin key until Steam login lands.
- **Migrations need an explicit deploy step,** because auto-migrate only runs in Development.
- **Cold starts need a friendly UI state,** and possibly retries if the Vercel proxy times out while Render wakes up.
- **Render terminates TLS in front of the container,** so the app must read forwarded headers. Otherwise `UseHttpsRedirection()` can cause redirect loops and wrong callback URLs (this matters for Steam login).
- **With many users, refresh distinct games, not wishlists,** so Steam and ITAD call volume grows with the number of unique games, not users × games.

---

## 3. Phases

### Phase 1 — Cleanup and CI
**Goal:** fix the known correctness issues and add a safety net before touching infrastructure.

Tasks:
1. **Region.** Set `Steam:CountryCode` to `ph` in `appsettings.json`. Confirm `MoneyFormatter` renders ₱ correctly and that `ItadClient` passes `country=PH`. Note in the README that changing the region later starts a new currency's history.
   *Reasoning:* the target users are in the Philippines, and the region must be fixed before production data accumulates.
2. **The "never discounted" verdict.** In `PriceInsightCalculator.Recommend`, when the current price equals the all-time low **and** `discountPercent == 0` **and** the history has never had a lower price than regular, return a new `Verdict.NeverDiscounted` (message along the lines of "Full price. Never been on sale. No sale to wait for yet."). Don't return `BuyNow` in that case. Add the verdict to the backend enum, `api/types.ts` and `VerdictBadge.tsx` (gamer-style label, e.g. "Vendor price"). Add tests.
   *Reasoning:* "Legendary drop" on a full-price game breaks trust in the verdicts, which are the core feature.
3. **Concurrent game creation.** In `GameService.SyncFromSteamAsync`, catch the unique-violation `DbUpdateException` (`PostgresException.SqlState == "23505"`), detach, and re-load the existing game instead of returning 500. Do the same for a concurrent duplicate wishlist add (→ `ConflictException`).
4. **Parsing tests.** Save trimmed real response samples under `GameScout.Tests/Fixtures/` for Steam `appdetails` (single and batched), store search, `IStoreBrowseService/GetItems`, ITAD lookup and ITAD history. Test the clients with a fake `HttpMessageHandler`. Include an edge case per client: missing price, free game, unknown app.
5. **README.** Prerequisites (.NET 10 SDK, Node, Postgres), user-secrets commands for the connection string and ITAD key, running the API and the web app, the fact that ITAD is what gives instant history (without it, verdicts show "Scouting…" for 30 days), and an updated feature checklist (V1 done).
6. **CI.** Add `.github/workflows/ci.yml` on push and PR: set up .NET 10 and Node, `dotnet build`, `dotnet test`, `npm ci && npm run build && npm run lint`.

Done when: CI is green and the new verdict and conflict handling are covered by tests.

---

### Phase 2 — Move the price refresh out of the web process
**Goal:** price history keeps growing even while the hosted API sleeps.

Tasks:
1. Extract all service registration from `Program.cs` into an extension method, e.g. `services.AddGameScoutCore(configuration)` (options, DbContext, HTTP clients, repositories, services). Then the web host and a job host can share it.
2. Add a run-once job mode. Preferred: `dotnet GameScout.Api.dll refresh` (check `args` at the top of `Program.cs`, build a plain `Host` with `AddGameScoutCore`, run the refresh, exit with code 0 or non-zero). Alternative if cleaner: a separate `GameScout.Jobs` console project referencing the API project. Pick one and explain why.
3. Change the refresh to work on **all tracked games** (distinct games on any wishlist), not "the wishlist". Rename to something like `IPriceRefreshService.RefreshTrackedGamesAsync`. The `POST /api/wishlist/refresh` endpoint and the job both call it. This prepares for multiple users (Phase 5).
4. **Cross-process lock.** Wrap the refresh in a Postgres session advisory lock: open the DbContext connection explicitly, `SELECT pg_try_advisory_lock(<constant key>)`, and release it in `finally`. If the lock is already held, skip and return a result saying a refresh is already running. The manual endpoint should return that as a normal response (or 409) that the frontend shows nicely.
5. Make the ITAD backfill inside the refresh tolerant of partial failure (it already logs and continues; keep that) and keep the 12h re-sync rule.
6. Add a config flag so production can turn off the in-process `PriceRefreshBackgroundService` (`PriceRefresh:Enabled=false`). Keep it on for local dev.
7. Add `.github/workflows/price-refresh.yml`:
   - `schedule: cron: "0 */6 * * *"` plus `workflow_dispatch`
   - `concurrency: { group: price-refresh, cancel-in-progress: false }`
   - Steps: checkout, setup .NET, run the job with `ConnectionStrings__GameScout`, `IsThereAnyDeal__ApiKey` and `Steam__CountryCode` from GitHub secrets/vars.
   - The job must fail loudly (non-zero exit) on fatal errors so I see it in Actions.

*Reasoning:* Render's free instance sleeps after 15 minutes idle, so an in-process timer wouldn't run most of the time. A scheduled Actions job is free, independent of the API being awake, and talks to Neon directly. The advisory lock is needed because the job and the API run on different machines.

Done when: `dotnet run --project GameScout.Api -- refresh` works locally against my dev database, the workflow file passes a dry review, and the lock is shown to skip a second concurrent run (test or documented manual check).

---

### Phase 3 — Free deployment (private preview)
**Goal:** GameScout runs online at $0, with writes protected.

Tasks:
1. **Dockerfile** (repo root or `GameScout.Api/`): multi-stage build (`sdk:10.0` → `aspnet:10.0`, a slim or chiseled variant if it works). Listen on the port Render provides (`PORT` env var; set `ASPNETCORE_HTTP_PORTS` accordingly) **(verify Render's current port convention)**. Use workstation GC and consider `DOTNET_GCHeapHardLimit` to stay within 512 MB. Add `.dockerignore`.
2. **Proxy-aware hosting:** add `UseForwardedHeaders` (`X-Forwarded-For`, `X-Forwarded-Proto`, `X-Forwarded-Host`) before other middleware, with known proxies cleared appropriately for Render. Remove `UseHttpsRedirection()` in production, or make sure it honors forwarded proto, because TLS ends at Render and Vercel.
3. **Health endpoint:** `GET /healthz` returning 200 without touching the database, for Render's health check and wake-up pings.
4. **Migrations in deploy:** add a GitHub Actions workflow (or a step in CI on `main`) that applies EF migrations to Neon. Use an EF migration bundle or `dotnet ef database update` with the Neon connection string from secrets. Never auto-migrate on app startup in production.
5. **Temporary admin key:** middleware that, in production, rejects non-GET `/api/*` requests without a valid `X-Admin-Key` header (compare in constant time; key from config `Admin:Key`). Frontend: if a write returns 401/403, prompt once for the key, store it in `localStorage` (wrapped in try/catch), and send it on writes. This is removed in Phase 5.
6. **Vercel config** (`GameScout.Web/vercel.json`):
   - Rewrite `/api/:path*` → `https://<my-render-service>.onrender.com/api/:path*`.
   - SPA fallback rewrite to `/index.html`.
   - Read the Render URL from one place, and tell me where to change it.
7. **Cold-start UX:**
   - On app load, fire a fire-and-forget `fetch('<render-url>/healthz', { mode: 'no-cors' })` to start waking the API early.
   - If the first wishlist request is slow (over ~3s), show a "Waking up the scout…" state instead of a bare spinner.
   - Retry `502`/`503`/`504` a few times with backoff, since the Vercel proxy may time out before Render finishes waking **(verify Vercel's external rewrite timeout)**.
8. **Neon:** connection string with `SSL Mode=Require`. Check Npgsql pool settings work with Neon's scale-to-zero (reasonable `Timeout`, maybe `Keepalive`).
9. **Docs:** a `DEPLOY.md` step-by-step for me: create the Neon project, create the Render web service from the Dockerfile with env vars, import the repo into Vercel with root `GameScout.Web`, add the GitHub secrets, run the first migration, and set the ITAD key.

*Reasoning:*
- Vercel + rewrite gives one origin (no CORS, first-party cookies later).
- Render is the only simple free Docker host with no card.
- Neon is the only free Postgres here that doesn't expire.
- The admin key stops strangers from editing my list before real auth exists.

Done when: a fresh deploy from `DEPLOY.md` works end to end and writes without the key are rejected.

---

### Phase 4 — Price-history chart
**Goal:** show the history that already exists in the API.

Tasks:
1. Add `api.getPriceHistory(appId)` and a `usePriceHistory(appId)` hook (load only when the chart opens).
2. Build a small chart component:
   - A step-line chart (prices hold until the next point) of price over time.
   - Horizontal markers for the all-time, 12-month and 6-month lows from the insights already in the wishlist response.
   - Different styling for Steam snapshots vs ITAD points is optional.
   - Prefer lightweight SVG (or a small library if justified).
   - Make it accessible: a text summary, sensible colors in the dark theme.
3. Open it from the card and row views (expand panel or modal).

*Reasoning:* the endpoint exists and is unused. This is the cheapest high-value feature, and it makes the verdicts explainable.

---

### Phase 5 — Steam login and per-user wishlists
**Goal:** real accounts. Remove the admin key.

Tasks:
1. **Steam OpenID 2.0 login** with `AspNet.Security.OpenId.Steam` (aspnet-contrib) **(verify current package and .NET 10 support)** plus cookie authentication.
   - Login: `GET /api/auth/login`. Logout: `POST /api/auth/logout`. Current user: `GET /api/auth/me`.
   - The callback must go through the **Vercel domain** so the cookie is first-party. Forwarded headers from Phase 3 must give the correct host and scheme.
   - Cookie: `HttpOnly`, `Secure`, `SameSite=Lax`.
   - Persistent data-protection keys stored in Postgres (`PersistKeysToDbContext`), because Render's filesystem is ephemeral and keys would otherwise reset on each spin-down, logging everyone out.
2. **Profile data:** optionally fetch persona name and avatar via `ISteamUser/GetPlayerSummaries` with a Steam Web API key (config `Steam:WebApiKey`, a secret). If no key is set, fall back to showing the SteamID.
3. **Data model:**
   - New `User` (`Id`, `SteamId` as `long` unique, `PersonaName`, `AvatarUrl`, `CreatedAt`, `LastLoginAt`).
   - `WishlistItem` gets `UserId` (FK, cascade).
   - Replace the unique index on `GameId` with unique `(UserId, GameId)`, plus an index on `(UserId, Position)`.
   - **`Game` and `PriceHistory` stay global** (a shared cache), so every user benefits from the history any user's tracking builds.
   - Migration: assign existing wishlist rows to my account via a config value `Owner:SteamId`, applied by a one-off step or seeded at first login. Explain the approach before running it.
4. Scope every wishlist query and command by the current user (`[Authorize]` on the controllers). Search, game details, insights and price history can stay anonymous.
5. **Frontend:** "Sign in through Steam" button, user menu (avatar, logout), a logged-out landing state, and TanStack Query keys that include the user.
6. Remove the admin-key middleware and frontend prompt. Restrict `POST /refresh` (manual refresh) to signed-in users, still behind the advisory lock.

*Reasoning:* this was the original vision and the prerequisite for import, notifications and anything public. Keeping games and history global avoids duplicate API calls and makes history richer.

---

### Phase 6 — Import my Steam wishlist
**Goal:** pull my actual Steam wishlist instead of adding games by hand.

Tasks:
1. Use Steam's `IWishlistService/GetWishlist/v1?steamid=` **(verify endpoint, parameters and whether a key is required)**. It only works for public profiles. Handle private profiles with a clear message ("Set your Game details to Public on Steam, or add games manually").
2. `POST /api/wishlist/import`:
   - Add missing games, keeping Steam's priority order, appended after existing items.
   - Never delete manual additions.
   - Return counts (added, already present, failed).
3. **Rate limits:** Steam's store endpoints are rate-limited per IP **(verify current limits)**.
   - Create missing `Game` rows with minimal data, then fill prices with the **batched** `price_overview` call.
   - Fetch full `appdetails` and the ITAD backfill gradually: let the scheduled job pick up games with missing details or `ItadSyncedAt == null`, a few per run.
   - Don't make one inline call per game during the request.
4. Optional "Sync" mode later (add new Steam wishlist entries automatically in the scheduled job).

*Reasoning:* a wishlist can have hundreds of games, and the free Render instance (0.1 CPU) plus Steam rate limits make a big inline import fragile. Shifting the heavy lifting to the scheduled job keeps requests fast.

---

### Phase 7 — Discord notifications
**Goal:** get pinged when a wishlist game becomes worth buying.

Tasks:
1. Per-user settings:
   - `DiscordWebhookUrl`, stored as a secret: never logged or returned in full to the client. Validate that it's an `https://discord.com/api/webhooks/...` URL.
   - `NotifyOn` (BuyNow only, or BuyNow + GoodDeal).
2. On each `WishlistItem`, store `LastNotifiedVerdict` and `LastNotifiedAt`. In the scheduled job, after refreshing prices, compute verdicts per user's wishlist. Notify only on a **transition into** a notify-worthy verdict, or when a new, lower price beats the last notified price. No repeats every 6h.
3. Send compact Discord embeds: game, price (₱), discount, verdict message, sale end, Steam link. Batch per user per run.
4. A settings UI with "Send test message".

*Reasoning:* the scheduled job already runs on a timer for free. Discord webhooks need no mail provider, domain or deliverability work. Email can come later.

---

### Phase 8 — Later (don't start without asking)
- Buy score (a numeric score combining discount depth, distance from the lows, and sale frequency).
- Dashboard (best deals right now across the wishlist, sales ending soon).
- Multiple wishlists per user.
- Email notifications.
- A different region per user. This needs per-currency history handling and is a deliberate design change.

---

## 4. Working agreement recap
- One phase at a time. Stop for my review after each.
- Explain trade-offs when you deviate from this plan.
- Verify anything marked **(verify)** against current docs.
- Keep everything free-tier compatible: no services that need a credit card unless I approve.
