import type { ReactNode } from 'react'

/** A row of tiles that scrolls sideways and snaps to each tile. */
export function Shelf({ isPending, children, empty }: { isPending: boolean; children: ReactNode[]; empty: string }) {
  if (!isPending && children.length === 0) return <p className="text-sm text-ink-400">{empty}</p>
  return (
    <ul className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2">
      {isPending
        ? Array.from({ length: 5 }, (_, i) => <li key={i} aria-hidden="true" className="aspect-[460/300] w-56 shrink-0 animate-pulse rounded-lg bg-ink-800/60 sm:w-60" />)
        : children}
    </ul>
  )
}

/** Shown in place of a shelf whose games didn't load. */
export function ShelfError({ name }: { name: string }) {
  return <p className="text-sm text-ink-400">Couldn't load {name}. Try again later.</p>
}

interface TileProps {
  href: string
  imageUrl: string | null
  fallbackIcon: ReactNode
  name: string
  /** A small label on the image, such as the store. */
  badge?: ReactNode
  isDimmed?: boolean
  children: ReactNode
}

/** A game's art with its name and one or two lines under it, the same shape on every shelf. */
export function Tile({ href, imageUrl, fallbackIcon, name, badge, isDimmed = false, children }: TileProps) {
  return (
    <li className={`w-56 shrink-0 snap-start sm:w-60 ${isDimmed ? 'opacity-60 hover:opacity-100' : ''}`}>
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        className="group block h-full overflow-hidden rounded-lg border border-white/[0.07] bg-ink-900/80 transition-colors hover:border-gold-300/50"
      >
        <div className="relative aspect-[460/215] overflow-hidden bg-ink-800">
          {imageUrl ? (
            <img src={imageUrl} alt="" loading="lazy" className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
          ) : (
            <span className="grid size-full place-items-center text-ink-500">{fallbackIcon}</span>
          )}
          {badge && <span className="absolute left-2 top-2 rounded bg-ink-950/80 px-1.5 py-0.5 text-[11px] font-medium text-ink-200 backdrop-blur-sm">{badge}</span>}
        </div>
        <div className="px-2.5 pb-2.5 pt-2">
          <p className="truncate text-sm font-medium text-ink-100 group-hover:text-gold-300">{name}</p>
          <div className="mt-0.5 text-xs leading-snug">{children}</div>
        </div>
      </a>
    </li>
  )
}

/** The number on a shelf's tab, hidden when there's nothing to count. */
export function TabCount({ count }: { count: number | null | undefined }) {
  return count ? <span className="text-ink-400">{count}</span> : null
}
