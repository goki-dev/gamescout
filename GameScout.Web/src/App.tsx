import { SearchPanel } from './components/SearchPanel'
import { Wishlist } from './components/Wishlist'

export default function App() {
  return (
    <div className="min-h-dvh">
      <header className="border-b border-slate-800/80 bg-slate-950/80">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-4">
          <img src="/favicon.svg" alt="" className="size-7" />
          <div>
            <h1 className="text-lg font-bold tracking-tight text-slate-100">GameScout</h1>
            <p className="text-xs text-slate-500">Know when a Steam sale is actually worth it</p>
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-5xl flex-col gap-8 px-4 py-8">
        <SearchPanel />
        <Wishlist />
      </main>
    </div>
  )
}
