import { useState } from 'react'
import { Backdrop } from './components/Backdrop'
import { DiscoverBar, DiscoverPanel } from './components/Discover'
import { GameList } from './components/GameList'
import { Hero } from './components/Hero'
import { ProfileMenu } from './components/ProfileMenu'
import { SearchBox } from './components/SearchBox'
import { useDebouncedValue } from './hooks/useDebouncedValue'
import { useMediaQuery } from './hooks/useMediaQuery'
import { moveGuestGames, useGameSearch, useTopSales, useWishlist } from './hooks/useGames'
import { forgetProfile } from './hooks/useProfile'
import { useSteamId } from './hooks/useSteamId'
import { useViewMode, type ViewMode } from './hooks/useViewMode'

/** Long enough to finish a word: every search asks Steam and ITAD for data. */
const SEARCH_DELAY_MS = 700
const MIN_QUERY_LENGTH = 2
/** Wide enough for the side panel next to the list (Tailwind's `xl`). */
const WIDE_SCREEN = '(min-width: 80rem)'

export default function App() {
  const [steamId, setSteamId] = useSteamId()

  function changeSteamId(next: string | null) {
    if (next) moveGuestGames(next)
    else forgetProfile()
    setSteamId(next)
  }

  return (
    // Clipped, so stardust below the last card doesn't make the page longer.
    <div className="min-h-dvh overflow-clip">
      <Backdrop />
      <header className="mx-auto flex max-w-6xl xl:max-w-7xl 2xl:max-w-[100rem] items-center gap-2 px-4 py-4 sm:gap-3">
        <img src="/favicon.svg" alt="" className="size-8 drop-shadow-[0_1px_4px_rgb(0_0_0/0.7)] sm:size-11" />
        <div className="mr-auto">
          <h1 className="site-title font-loot text-xl font-black leading-tight sm:text-[1.75rem]">GameScout</h1>
          <p className="hidden text-sm text-ink-200 [text-shadow:0_1px_4px_rgb(0_0_0/0.8)] sm:block">Know when a Steam sale is actually worth it</p>
        </div>
        <ProfileMenu steamId={steamId} onChange={changeSteamId} />
      </header>
      <Hero />

      <main className="mx-auto max-w-6xl px-4 xl:max-w-7xl 2xl:max-w-[100rem] pb-12 pt-6">
        <Home key={steamId} steamId={steamId} />
      </main>
    </div>
  )
}

function Home({ steamId }: { steamId: string | null }) {
  const wishlist = useWishlist(steamId)
  const [viewMode, setViewMode] = useViewMode()
  const { list } = wishlist
  const [typed, setTyped] = useState('')
  const delayed = useDebouncedValue(typed.trim(), SEARCH_DELAY_MS)
  // Clearing the box brings the list back at once.
  const query = typed.trim().length >= MIN_QUERY_LENGTH && delayed.length >= MIN_QUERY_LENGTH ? delayed : null
  const isWide = useMediaQuery(WIDE_SCREEN)

  return (
    // On wide screens, extras sit in a panel beside the list instead of above it.
    <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_21rem] xl:items-start xl:gap-6">
      <div className="min-w-0">
        {/* The first list's title and controls join this panel from below. */}
        <div className="panel rounded-t-xl border border-b-0 p-3 sm:px-4 sm:pt-4">
          <SearchBox value={typed} onChange={setTyped} />
          {!query && !isWide && <DiscoverBar wishlistIds={list.appIds} wishlistGames={list.games} />}
        </div>
        {query && (
          <div>
            <SearchResults query={query} viewMode={viewMode} onViewModeChange={setViewMode} />
          </div>
        )}
        {/* Hidden instead of removed, so the list is as it was after a search. */}
        <div className={query ? 'hidden' : 'flex flex-col gap-8'}>
          {(steamId || list.appIds.length > 0) && (
            <GameList
              title={steamId ? 'Wishlist' : 'Your list'}
              note={steamId ? undefined : 'Saved in this browser. These games join your wishlist when you add your Steam ID.'}
              list={list}
              sortKey="gamescout.sort"
              orderLabel="Custom order"
              viewMode={viewMode}
              onViewModeChange={setViewMode}
              onRemove={wishlist.remove}
              onReorder={wishlist.reorder}
              empty={<EmptyWishlist isSteamListEmpty={wishlist.isSteamListEmpty} />}
            />
          )}
          {!steamId && <TopSales viewMode={viewMode} onViewModeChange={setViewMode} />}
        </div>
      </div>
      {isWide && <DiscoverPanel wishlistIds={list.appIds} wishlistGames={list.games} />}
    </div>
  )
}

interface ViewProps {
  viewMode: ViewMode
  onViewModeChange: (mode: ViewMode) => void
}

function SearchResults({ query, viewMode, onViewModeChange }: ViewProps & { query: string }) {
  return (
    <GameList
      title={`Results for "${query}"`}
      list={useGameSearch(query)}
      sortKey="gamescout.searchSort"
      orderLabel="Best match"
      viewMode={viewMode}
      onViewModeChange={onViewModeChange}
      keepOrder
      empty={<p className="text-sm text-ink-400">No games on Steam match "{query}". Check the spelling or try fewer words.</p>}
    />
  )
}

/** What visitors see until they add their Steam ID. */
function TopSales({ viewMode, onViewModeChange }: ViewProps) {
  return (
    <GameList
      title="Top sales on Steam"
      note="Best-selling games on sale right now. Add your Steam ID to see your own wishlist."
      list={useTopSales()}
      sortKey="gamescout.topSalesSort"
      orderLabel="Best selling"
      showRank
      viewMode={viewMode}
      onViewModeChange={onViewModeChange}
      empty={<p className="text-sm text-ink-400">Steam has no top sales right now. You can still search for a game above.</p>}
    />
  )
}

function EmptyWishlist({ isSteamListEmpty }: { isSteamListEmpty: boolean }) {
  return (
    <>
      <p className="font-medium text-ink-300">{isSteamListEmpty ? "Steam didn't return any games" : 'Your wishlist is empty'}</p>
      <p className="mt-1 text-sm text-ink-500">
        {isSteamListEmpty
          ? 'Your wishlist is empty or private. If it has games, set Game details to Public in your Steam privacy settings, then reload.'
          : 'Add games to your wishlist on Steam, then reload.'}
      </p>
    </>
  )
}
