# How GameScout's code fits together

Which file uses which, drawn from the code's imports. GitHub draws these diagrams; to edit one, change the Mermaid
text. An arrow means "uses". `src/api/types.ts` is left out: nearly every file uses it for the shapes of the data.

## Overview

Two halves, joined by HTTP: the React site in the browser, and small functions on Vercel that call Steam, IsThereAnyDeal
(ITAD) and the stores. Only the server talks to outside services, so the ITAD key never reaches the browser.

```mermaid
flowchart LR
  subgraph Browser["Browser (src/)"]
    UI["Components<br/>App, GameList, cards, Loot board"]
    Hooks["Hooks<br/>useWishlist, useTopSales, useInsights…"]
    Logic["Pure logic (lib)<br/>verdicts, sorts, sales, lists"]
    Queries["api/queries.ts<br/>TanStack Query options"]
    Client["api/client.ts<br/>the browser's only network seam"]
    Storage["lib/storage.ts, priceCache.ts<br/>saved prices and settings"]
  end
  subgraph Vercel["Vercel functions (api/)"]
    Functions["api/*.js<br/>one function per address"]
    Lib["api/_lib<br/>Steam, ITAD, stores, shared cache"]
    Http["_lib/http.js<br/>the server's only network seam"]
  end
  Outside["Steam · ITAD · Epic · GOG · Xbox"]
  Caches[("Vercel caches<br/>CDN + Runtime Cache")]

  UI --> Hooks
  UI --> Logic
  Hooks --> Queries
  Hooks --> Logic
  Queries --> Client
  Queries --> Storage
  Client -- "HTTP /api/..." --> Functions
  Functions --> Lib
  Lib --> Http
  Http --> Outside
  Functions -.-> Caches
```

## Browser side: components

What's on the page, and which component draws which.

```mermaid
flowchart LR
  main["main.tsx"] --> App["App.tsx"]
  App --> Top["Top of the page<br/>Hero · ProfileMenu · SteamIdForm · SearchBox"]
  App --> LootBoard
  App --> GameList

  subgraph Board["Loot board"]
    LootBoard["LootBoard"] --> Shelves["shelves/index.tsx<br/>SHELVES"]
    Shelves --> Free["FreeLootShelf"]
    Shelves --> Pass["GamePassShelf"]
    Shelves --> Picks["PicksShelf"]
  end

  subgraph Lists["Game list"]
    GameList["GameList"] --> Header["GameListHeader · ListNotices<br/>SortControl · ViewToggle · FreeGamesCheckbox"]
    GameList --> Sortable["SortableGames<br/>drag and drop"]
    GameList --> More["LoadMore · PullToLoad · Skeletons"]
    Sortable --> Card["WishlistCard"]
    Sortable --> Row["WishlistRow<br/>compact view"]
    Card --> Parts["Card parts<br/>PriceTag · VerdictBadge · DealStrip · SaleEnds<br/>BundleChip · CheaperElsewhere · GamePassTag · GameControls"]
    Row --> Parts
    Parts --> History["PriceHistory<br/>chart + StorePrices"]
  end
```

## Browser side: where the data comes from

Components get their data from hooks. Every request goes through `api/queries.ts` or `api/client.ts`, and saved
copies through `lib/storage.ts`.

```mermaid
flowchart LR
  subgraph Components
    App["App.tsx"]
    GameList["GameList"]
    Hero["Hero"]
    Shelves["FreeLootShelf · GamePassShelf"]
    Picks["PicksShelf"]
  end

  subgraph Hooks
    Lists["useWishlist · useTopSales · useGameSearch"]
    useGameList["useGameList"]
    useLocalChanges["useLocalChanges<br/>added, removed, reordered"]
    useInsights["useInsights<br/>verdicts"]
    useHero["useHero"]
    ShelfHooks["useFreeGames · useGamePass"]
  end

  subgraph Seams["Data seams"]
    queries["api/queries.ts"]
    client["api/client.ts"]
    priceCache["lib/priceCache.ts<br/>saved prices and verdicts"]
    historyMemory["lib/historyMemory.ts"]
    storage["lib/storage.ts"]
  end

  Server["Vercel functions<br/>/api/..."]

  App --> Lists
  Lists --> useGameList
  Lists --> useLocalChanges
  GameList --> useInsights
  Hero --> useHero
  Shelves --> ShelfHooks
  Picks --> client

  useGameList --> queries
  useInsights --> queries
  useInsights --> priceCache
  useHero --> queries
  ShelfHooks --> client
  useLocalChanges --> storage

  queries --> client
  queries --> priceCache
  queries --> historyMemory
  historyMemory --> client
  priceCache --> storage
  client --> Server
```

## Browser side: pure logic

Files in `src/lib` with no screen and no network: they take data and return data, so tests can check them directly.

```mermaid
flowchart LR
  queries["api/queries.ts"] --> insights["insights.ts"]
  insights --> rules["verdictRules.ts<br/>VERDICT_RULES"]
  insights --> dealHistory["dealHistory.ts<br/>record discounts, last sale"]
  rules --> dealHistory

  GameList["GameList"] --> listed["listedGames.ts"]
  GameList --> rarity["rarity.ts"]
  listed --> sorts["sorts.ts<br/>SORTS"]
  listed --> sale["sale.ts"]
  rarity --> sale

  Cards["WishlistCard · WishlistRow"] --> verdicts["verdicts.ts<br/>VERDICTS"]
  Cards --> notes["saleStanding.ts · lastSale.ts · format.ts"]
  Shelves["Loot board shelves"] --> shelfLogic["giveaways.ts · suggestions.ts"]
```

## Server side

Each file in `api/` answers one address. Every one is wrapped in `handler` (`_lib/handler.js`) and reads its input
with `_lib/params.js`; those two arrows are left out below to keep it readable.

```mermaid
flowchart LR
  subgraph Functions["api/"]
    wishlist["wishlist.js"]
    profile["profile.js · resolve.js"]
    topsales["topsales.js · search.js"]
    games["games.js"]
    history["history.js · ids.js"]
    suggest["suggest.js"]
    freegames["freegames.js"]
    gamepass["gamepass.js"]
  end

  subgraph Lib["api/_lib"]
    steamCommunity["steamCommunity.js"]
    steamStore["steamStore.js · steamItems.js"]
    steamTags["steamTags.js"]
    itad["itad.js · storeDeals.js"]
    sharedGames["sharedGames.js"]
    sharedCache["sharedCache.js"]
    gameRecord["gameRecord.js"]
    giveaways["giveaways.js<br/>GIVEAWAY_SOURCES"]
    stores["epic.js · gog.js · gogHomepage.js<br/>steamGiveaways.js"]
    xbox["xbox.js"]
    http["http.js"]
  end

  Steam["Steam"]
  ITAD["ITAD"]
  Shops["Epic · GOG"]
  Xbox["Xbox"]
  Runtime[("Runtime Cache")]

  wishlist & profile --> steamCommunity
  topsales --> steamStore
  games --> steamStore & itad & sharedGames & gameRecord
  sharedGames --> sharedCache
  sharedCache -.-> Runtime
  history --> itad
  suggest --> steamTags
  steamTags --> steamStore
  freegames --> giveaways
  giveaways --> stores
  stores --> steamStore
  gamepass --> xbox

  steamCommunity & steamStore & steamTags & itad & stores & xbox --> http
  http --> Steam & ITAD & Shops & Xbox
```

`history.js`, `suggest.js`, `freegames.js` and `gamepass.js` are also shared through Vercel's CDN cache, set by
`handler`. The Wishlist Lows extension calls `ids.js` and `history.js` too.
