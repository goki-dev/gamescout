import { SearchPanel } from './components/SearchPanel'
import { SteamIdForm } from './components/SteamIdForm'
import { Wishlist } from './components/Wishlist'
import { useWishlist } from './hooks/useGames'
import { useSteamId } from './hooks/useSteamId'

export default function App() {
  const [steamId, setSteamId] = useSteamId()

  return (
    <div className="min-h-dvh">
      <header className="border-b border-slate-800/80 bg-slate-950/80">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-3 px-4 py-4">
          <img src="/favicon.svg" alt="" className="size-7" />
          <div className="mr-auto">
            <h1 className="text-lg font-bold tracking-tight text-slate-100">GameScout</h1>
            <p className="text-xs text-slate-500">Know when a Steam sale is actually worth it</p>
          </div>
          {steamId && (
            <button
              type="button"
              onClick={() => setSteamId(null)}
              className="rounded-md border border-slate-700 px-3 py-1.5 text-sm text-slate-300 hover:border-slate-500 hover:text-slate-100"
            >
              Change Steam ID
            </button>
          )}
        </div>
      </header>

      <main className="mx-auto flex max-w-5xl flex-col gap-8 px-4 py-8">
        {steamId ? <WishlistPage key={steamId} steamId={steamId} /> : <SteamIdForm onSubmit={setSteamId} />}
      </main>
    </div>
  )
}

function WishlistPage({ steamId }: { steamId: string }) {
  const wishlist = useWishlist(steamId)
  return (
    <>
      <SearchPanel wishlistIds={wishlist.appIds} onAdd={wishlist.add} />
      <Wishlist wishlist={wishlist} />
    </>
  )
}
