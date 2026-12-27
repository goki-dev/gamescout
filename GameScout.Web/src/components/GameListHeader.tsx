import type { ReactNode } from 'react'

interface GameListHeaderProps {
  headingId: string
  title: string
  /** Shown beside the title; null before the list loads. */
  count: number | null
  note?: string
  /** "Prices updated 2 hours ago"; null before prices load. */
  updated: string | null
  /** Sort, filters and view; null hides them. */
  controls: ReactNode
}

/** A rule under the title and controls separates them from the games, with no box around them. */
export function GameListHeader({ headingId, title, count, note, updated, controls }: GameListHeaderProps) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 border-b border-white/[0.07] pb-3">
      <div>
        <h2 id={headingId} className="font-display text-xl font-bold text-ink-100">
          {title} {count !== null && <span className="text-ink-500">({count})</span>}
        </h2>
        {note && <p className="text-sm text-ink-400">{note}</p>}
        {updated && <p className="text-xs text-ink-500">Prices updated {updated}</p>}
      </div>
      {controls && <div className="flex flex-wrap items-center gap-2">{controls}</div>}
    </div>
  )
}
