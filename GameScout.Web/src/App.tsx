import { GameList } from './components/GameList'
import { ProfileMenu } from './components/ProfileMenu'
import { SearchPanel } from './components/SearchPanel'
import { moveGuestGames, useTopSales, useWishlist } from './hooks/useGames'
import { forgetProfile } from './hooks/useProfile'
import { ParallaxBackdrop, ParallaxSwitcher, useParallaxDemo } from './demo/ParallaxDemo'
import { isOnSale } from './lib/wishlist'
import { useSteamId } from './hooks/useSteamId'
import { useViewMode, type ViewMode } from './hooks/useViewMode'

export default function App() {
  const [steamId, setSteamId] = useSteamId()
  const [effect, setEffect] = useParallaxDemo()

  function changeSteamId(next: string | null) {
    if (next) moveGuestGames(next)
    else forgetProfile()
    setSteamId(next)
  }

  return (
    <div className="relative isolate min-h-dvh pb-28">
      <header className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-4 sm:gap-3">
        <img src="/favicon.svg" alt="" className="size-8 sm:size-9" />
        <div className="mr-auto">
          <h1 className="font-display text-lg font-extrabold text-ink-100 sm:text-2xl">GameScout</h1>
          <p className="hidden text-sm text-ink-400 sm:block">Know when a Steam sale is actually worth it</p>
        </div>
        <ProfileMenu steamId={steamId} onChange={changeSteamId} />
      </header>

      <main className="mx-auto flex max-w-6xl flex-col gap-8 px-4 pb-12 pt-2">
        <Home key={steamId} steamId={steamId} effect={effect} />
      </main>
      <ParallaxSwitcher effect={effect} onChange={setEffect} />
    </div>
  )
}

function Home({ steamId, effect }: { steamId: string | null; effect: string }) {
  const wishlist = useWishlist(steamId)
  const [viewMode, setViewMode] = useViewMode()
  const { list } = wishlist

  return (
    <>
      {steamId && <ParallaxBackdrop effect={effect} game={list.games.find(isOnSale)} />}
      <div className="demo-hero-space -mb-8" />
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
      {!steamId && <TopSales effect={effect} viewMode={viewMode} onViewModeChange={setViewMode} />}
    </>
  )
}

/** What visitors see until they add their Steam ID. */
function TopSales({ effect, viewMode, onViewModeChange }: { effect: string; viewMode: ViewMode; onViewModeChange: (mode: ViewMode) => void }) {
  const list = useTopSales()
  return (
    <>
    <ParallaxBackdrop effect={effect} game={list.games.find(isOnSale)} />
    <GameList
      title="Top sales on Steam"
      note="Best-selling games on sale right now. Add your Steam ID to see your own wishlist."
      list={list}
      sortKey="gamescout.topSalesSort"
      orderLabel="Best selling"
      viewMode={viewMode}
      onViewModeChange={onViewModeChange}
      empty={<p className="text-sm text-ink-400">Steam has no top sales right now. You can still search for a game above.</p>}
    />
    </>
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
