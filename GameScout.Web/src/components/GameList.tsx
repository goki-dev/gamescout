import { type ReactNode, useCallback, useId, useRef, useState } from 'react'
import type { GameListState } from '../hooks/useGameList'
import { useInsights } from '../hooks/useInsights'
import { useReorderAnimation } from '../hooks/useReorderAnimation'
import { useSettledOrder } from '../hooks/useSettledOrder'
import { useLoadOnPause } from '../hooks/useLoadOnPause'
import { PULL_ZONE, usePullToLoad } from '../hooks/usePullToLoad'
import { useSortMode } from '../hooks/useSortMode'
import type { ViewMode } from '../hooks/useViewMode'
import { formatRelative } from '../lib/format'
import { listGames } from '../lib/listedGames'
import { sortByRarity } from '../lib/rarity'
import { FreeGamesCheckbox } from './FreeGamesCheckbox'
import { GameListHeader } from './GameListHeader'
import { ListNotices } from './ListNotices'
import { LoadMore } from './LoadMore'
import { PullToLoad } from './PullToLoad'
import { Skeletons } from './Skeletons'
import { SortableGames } from './SortableGames'
import { SortControl } from './SortControl'
import { ViewToggle } from './ViewToggle'

/** Games shown at first, and added each time the user reaches the end of the list. */
const PAGE_SIZE = 10

/** How long the rarity order waits for verdicts to stop arriving before cards move. */
const SETTLE_MS = 600

interface GameListProps {
  title: string
  /** A line under the title. */
  note?: string
  list: GameListState
  /** Where the sort order is remembered. */
  sortKey: string
  /** Name of the order the games come in, e.g. "Custom order". */
  orderLabel: string
  viewMode: ViewMode
  onViewModeChange: (mode: ViewMode) => void
  /** Leave out to hide the remove buttons. */
  onRemove?: (appId: number) => void
  /** Leave out to turn off dragging. */
  onReorder?: (appIds: number[]) => void
  /** Number each game by its place in the list's own order, e.g. Steam's best sellers. */
  showRank?: boolean
  /** Show every game in the list's own order: no sales first, and no hiding free games. For search results. */
  keepOrder?: boolean
  /** How many games show before loading more; then PAGE_SIZE more at a time. */
  firstPage?: number
  /**
   * How more games load: 'pause' when the next placeholders stay on screen for a moment, 'pull' when the visitor
   * scrolls past the bottom like a rubber band.
   */
  loadMore?: 'pause' | 'pull'
  /** Shown when there are no games. */
  empty: ReactNode
}

/** Games with prices and verdicts, loaded a page at a time: the wishlist or Steam's top sales. */
export function GameList({
  title,
  note,
  list,
  sortKey,
  orderLabel,
  viewMode,
  onViewModeChange,
  onRemove,
  onReorder,
  showRank = false,
  keepOrder = false,
  firstPage = PAGE_SIZE,
  loadMore = 'pause',
  empty,
}: GameListProps) {
  const headingId = useId()
  const [sort, setSort] = useSortMode(sortKey)
  // Not remembered on purpose: free games stay hidden until asked for on each visit.
  const [showFree, setShowFree] = useState(false)

  const { games, error } = list
  const [shownCount, setShownCount] = useState(firstPage)
  const showMore = useCallback(() => setShownCount((count) => count + PAGE_SIZE), [])
  const { sorted, free, listed } = listGames(games, { sort, keepOrder, showFree })
  const insights = useInsights(listed.slice(0, shownCount))
  // Sorts only what's loaded, using verdicts already in memory: checking the whole list would cost an ITAD request
  // per game. New verdicts are sorted in with the rest once they stop arriving, so cards move once, not per verdict.
  const isRarity = sort.key === 'rarity'
  const displayed = useSettledOrder(isRarity ? sortByRarity(insights.games, sort.direction) : insights.games, SETTLE_MS, isRarity)
  const isWaitingOnLimit = list.isWaitingOnLimit || insights.isWaitingOnLimit
  // Placeholders for the next games are what loads them on a pause, so the rubber band shows none.
  const skeletonCount = loadMore === 'pause' ? Math.min(PAGE_SIZE, listed.length - displayed.length) : 0
  const listRef = useRef<HTMLUListElement>(null)
  // Dragging only makes sense in custom order; with any other sort, the sort decides.
  const canDrag = onReorder !== undefined && sort.key === 'custom'
  useLoadOnPause(listRef, `${viewMode}:${displayed.length}:${skeletonCount}`, showMore)
  const pullZoneRef = useRef<HTMLDivElement>(null)
  const canPull = loadMore === 'pull' && displayed.length < listed.length
  const { pull, holdBack } = usePullToLoad(pullZoneRef, canPull, showMore)
  // Cards slide to their new places when the sort moves them, instead of jumping.
  useReorderAnimation(listRef, displayed.map((game) => game.appId).join(','), !canDrag)
  // The same number whatever the sort, so sorting by price still shows each game's place among the best sellers.
  const rankOf = (appId: number) => (showRank ? list.appIds.indexOf(appId) + 1 || undefined : undefined)

  const lastUpdated = games
    .map((i) => i.fetchedAt)
    .sort()
    .at(0)

  return (
    // Without overflow-anchor: none, browsers scroll to keep the skeletons in view when new games are added above
    // them, and the whole list would load by itself.
    <section
      aria-labelledby={headingId}
      // Rubber band: while scrolling past the end, the list is held back so it only creeps up (usePullToLoad).
      style={holdBack ? { translate: `0 ${holdBack}px` } : undefined}
      className="group/list flex flex-col gap-4 [overflow-anchor:none]"
    >
      <GameListHeader
        headingId={headingId}
        title={title}
        count={games.length > 0 ? listed.length : null}
        note={note}
        updated={lastUpdated ? formatRelative(lastUpdated) : null}
        controls={
          games.length > 0 && (
            <>
              <SortControl
                sort={sort}
                customLabel={orderLabel}
                onChange={(next) => {
                  setSort(next)
                  setShownCount(firstPage)
                }}
              />
              {free.length > 0 && (
                <FreeGamesCheckbox
                  count={free.length}
                  checked={showFree}
                  onChange={(next) => {
                    setShowFree(next)
                    setShownCount(firstPage)
                  }}
                />
              )}
              <ViewToggle mode={viewMode} onChange={onViewModeChange} />
            </>
          )
        }
      />

      <ListNotices isWaitingOnLimit={isWaitingOnLimit} error={games.length > 0 ? error : null} />

      {list.isPending ? (
        <ul className={viewMode === 'compact' ? 'divide-y divide-ink-800' : 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5'}>
          <Skeletons count={Math.min(firstPage, list.appIds.length || firstPage)} compact={viewMode === 'compact'} />
        </ul>
      ) : error && games.length === 0 ? (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-6 text-sm text-rose-200">
          <p>{error.message}</p>
          <button type="button" onClick={list.retry} className="mt-3 font-medium underline">
            Try again
          </button>
        </div>
      ) : games.length === 0 ? (
        <div className="rounded-xl border border-dashed border-ink-700 px-6 py-12 text-center">{empty}</div>
      ) : listed.length === 0 ? (
        <p className="rounded-xl border border-dashed border-ink-700 px-6 py-12 text-center text-sm text-ink-400">
          Every game here is free. Tick "Show free games" to see them.
        </p>
      ) : (
        <SortableGames
          games={displayed}
          allIds={sorted.map((game) => game.appId)}
          listedCount={listed.length}
          viewMode={viewMode}
          canDrag={canDrag}
          skeletonCount={skeletonCount}
          listRef={listRef}
          rankOf={rankOf}
          onRemove={onRemove}
          onReorder={onReorder}
        />
      )}

      {displayed.length < listed.length &&
        (loadMore === 'pull' ? (
          <PullToLoad shown={displayed.length} total={listed.length} step={PAGE_SIZE} isPulling={pull > 0} onLoadMore={showMore} />
        ) : (
          <LoadMore shown={displayed.length} total={listed.length} onLoadMore={showMore} />
        ))}
      {/* Empty space to scroll into for the rubber band: reaching its end loads more. */}
      {canPull && <div ref={pullZoneRef} aria-hidden="true" style={{ height: PULL_ZONE }} />}
    </section>
  )
}
