import { useEffect, useRef, useState } from 'react'
import { Backdrop } from './components/Backdrop'
import { GameList } from './components/GameList'
import { Hero } from './components/Hero'
import { LootBoard } from './components/LootBoard'
import { ProfileMenu } from './components/ProfileMenu'
import { SearchBox } from './components/SearchBox'
import { useDebouncedValue } from './hooks/useDebouncedValue'
import { useGameSearch } from './hooks/useGameSearch'
import { useTopSales } from './hooks/useTopSales'
import { useWishlist } from './hooks/useWishlist'
import { moveGuestGames } from './hooks/useLocalChanges'
import { forgetProfile } from './hooks/useProfile'
import { useSteamId } from './hooks/useSteamId'
import { useViewMode, type ViewMode } from './hooks/useViewMode'

/** Long enough to finish a word: every search asks Steam and ITAD for data. */
const SEARCH_DELAY_MS = 700
const MIN_QUERY_LENGTH = 2

/** Top sellers fill more of the page at first, since there's no wishlist to show. */
const TOP_SALES_FIRST_PAGE = 14

export default function App() {
  const [steamId, setSteamId] = useSteamId()
  const [typed, setTyped] = useState('')
  const delayed = useDebouncedValue(typed.trim(), SEARCH_DELAY_MS)
  // Clearing the box brings the list back at once.
  const query = typed.trim().length >= MIN_QUERY_LENGTH && delayed.length >= MIN_QUERY_LENGTH ? delayed : null
  const headerRef = useRef<HTMLElement>(null)

  // A class instead of state, so scrolling doesn't re-render the page.
  useEffect(() => {
    const update = () => headerRef.current?.classList.toggle('is-scrolled', window.scrollY > 8)
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [])

  function changeSteamId(next: string | null) {
    if (next) moveGuestGames(next)
    else forgetProfile()
    setSteamId(next)
  }

  return (
    // Clipped, so stardust below the last card doesn't make the page longer.
    <div className="min-h-dvh overflow-clip">
      <Backdrop />
      {/* Search sits in the header: on phones on a row of its own, on wider screens between the name and the profile.
          The header stays at the top while scrolling, so search is always in reach; its glass only shows once scrolled. */}
      <header className="sticky top-0 z-30 transition-colors [&.is-scrolled]:border-b [&.is-scrolled]:border-white/[0.07] [&.is-scrolled]:bg-ink-950/75 [&.is-scrolled]:backdrop-blur-lg" ref={headerRef}>
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-2 gap-y-3 px-4 py-3 sm:gap-x-3 lg:py-4 xl:max-w-7xl 2xl:max-w-[100rem]">
          <img src="/favicon.svg" alt="" className="size-8 drop-shadow-[0_1px_4px_rgb(0_0_0/0.7)] sm:size-11" />
          <div className="mr-auto lg:mr-0">
            <h1 className="site-title font-loot text-xl font-black leading-tight sm:text-[1.75rem]">GameScout</h1>
            <p className="hidden text-sm text-ink-200 [text-shadow:0_1px_4px_rgb(0_0_0/0.8)] sm:block">Don't pay full price for your backlog</p>
          </div>
          <div className="order-last w-full lg:order-none lg:mx-auto lg:w-auto lg:max-w-xl lg:flex-1">
            <SearchBox value={typed} onChange={setTyped} />
          </div>
          <ProfileMenu steamId={steamId} onChange={changeSteamId} />
        </div>
      </header>
      <Hero />

      <main className="mx-auto max-w-6xl px-4 xl:max-w-7xl 2xl:max-w-[100rem] pb-12 pt-6">
        <Home key={steamId} steamId={steamId} query={query} />
      </main>
    </div>
  )
}

function Home({ steamId, query }: { steamId: string | null; query: string | null }) {
  const wishlist = useWishlist(steamId)
  const [viewMode, setViewMode] = useViewMode()
  const { list } = wishlist

  return (
    // The wishlist is the main thing, across the full width. Extras are one shelf above it that can be hidden.
    <div className="flex flex-col gap-8">
      {!query && <LootBoard wishlistIds={list.appIds} wishlistGames={list.games} />}
      <div className="min-w-0">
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
      firstPage={TOP_SALES_FIRST_PAGE}
      loadMore="pull"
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
