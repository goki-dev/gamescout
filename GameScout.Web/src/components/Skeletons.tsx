import type { CSSProperties } from 'react'
import { COMPACT_GRID } from './WishlistRow'

function Bar({ className }: { className: string }) {
  return <span aria-hidden="true" className={`block rounded bg-ink-800 ${className}`} />
}

/** A gray bar standing in for text that's still loading inside a real card. */
export function SkeletonBar({ className }: { className: string }) {
  return <Bar className={`shimmer ${className}`} />
}

/** Starts each item slightly after the one before, so the light moves across the list like a wave. */
function shimmerDelay(index: number, step: number) {
  return { '--shimmer-delay': `${index * step}ms` } as CSSProperties
}

interface SkeletonsProps {
  count: number
  compact: boolean
}

/**
 * Blank cards or rows, the size of real ones, for a wishlist's <ul>. data-skeleton lets useLoadOnPause see
 * when they're on screen.
 */
export function Skeletons({ count, compact }: SkeletonsProps) {
  const Skeleton = compact ? SkeletonRow : SkeletonCard
  return Array.from({ length: count }, (_, i) => <Skeleton key={`skeleton-${i}`} index={i} />)
}

function SkeletonCard({ index }: { index: number }) {
  return (
    <li
      data-skeleton
      aria-hidden="true"
      style={shimmerDelay(index, 120)}
      className="shimmer flex flex-col rounded-xl border-2 border-ink-800 bg-ink-900"
    >
      <Bar className="aspect-[460/215] w-full rounded-none" />
      <div className="h-11 border-y border-ink-800" />
      <div className="flex flex-1 flex-col gap-3 p-4">
        <Bar className="h-5 w-3/4" />
        <Bar className="h-3 w-1/3" />
        <Bar className="h-4 w-full" />
        <div className="mt-4 grid grid-cols-3 gap-2">
          <Bar className="h-8" />
          <Bar className="h-8" />
          <Bar className="h-8" />
        </div>
        <Bar className="h-3 w-4/5" />
        <Bar className="h-7 w-1/2" />
        <Bar className="h-3 w-1/4" />
      </div>
    </li>
  )
}

function SkeletonRow({ index }: { index: number }) {
  return (
    <li
      data-skeleton
      aria-hidden="true"
      style={shimmerDelay(index, 60)}
      className={`shimmer ${COMPACT_GRID} border-l-4 border-l-ink-800 bg-ink-900 px-3 py-2`}
    >
      <span />
      <Bar className="aspect-[460/215] w-full" />
      <Bar className="h-4 w-2/3" />
      <Bar className="hidden h-4 w-3/4 lg:block" />
      <Bar className="hidden h-4 lg:block" />
      <Bar className="hidden h-4 lg:block" />
      <Bar className="hidden h-4 lg:block" />
      <Bar className="hidden h-6 w-4/5 rounded-full lg:block" />
      <span />
    </li>
  )
}
