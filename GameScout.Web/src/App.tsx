import { Backdrop } from './components/Backdrop'
import { GameList } from './components/GameList'
import { Hero } from './components/Hero'
import { ProfileMenu } from './components/ProfileMenu'
import { SearchPanel } from './components/SearchPanel'
import { moveGuestGames, useTopSales, useWishlist } from './hooks/useGames'
import { forgetProfile } from './hooks/useProfile'
import { useSteamId } from './hooks/useSteamId'
import { useViewMode, type ViewMode } from './hooks/useViewMode'

export default function App() {
  const [steamId, setSteamId] = useSteamId()

  function changeSteamId(next: string | null) {
    if (next) moveGuestGames(next)
    else forgetProfile()
    setSteamId(next)
  }

  return (
    <div className="min-h-dvh">
      <Backdrop />
      <header className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-4 sm:gap-3">
        <img src="/favicon.svg" alt="" className="size-8 sm:size-9" />
        <div className="mr-auto [text-shadow:0_1px_4px_rgb(0_0_0/0.8)]">
          <h1 className="font-display text-lg font-extrabold text-ink-100 sm:text-2xl">GameScout</h1>
          <p className="hidden text-sm text-ink-200 sm:block">Know when a Steam sale is actually worth it</p>
        </div>
        <ProfileMenu steamId={steamId} onChange={changeSteamId} />
      </header>
      <Hero />

      <main className="mx-auto flex max-w-6xl flex-col gap-8 px-4 pb-12 pt-8">
        <Home key={steamId} steamId={steamId} />
      </main>
    </div>
  )
}

function Home({ steamId }: { steamId: string | null }) {
  const wishlist = useWishlist(steamId)
  const [viewMode, setViewMode] = useViewMode()
  const { list } = wishlist

  return (
    <>
      <SearchPanel wishlistIds={list.appIds} listName={steamId ? 'wishlist' : 'your list'} onAdd={wishlist.add} />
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
    </>
  )
}

/** What visitors see until they add their Steam ID. */
function TopSales({ viewMode, onViewModeChange }: { viewMode: ViewMode; onViewModeChange: (mode: ViewMode) => void }) {
  return (
    <GameList
      title="Top sales on Steam"
      note="Best-selling games on sale right now. Add your Steam ID to see your own wishlist."
      list={useTopSales()}
      sortKey="gamescout.topSalesSort"
      orderLabel="Best selling"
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
          : 'Search for a game above to start tracking its price.'}
      </p>
    </>
  )
}
