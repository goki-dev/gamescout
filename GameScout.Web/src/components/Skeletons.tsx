import { COMPACT_GRID } from './WishlistRow'

/** A gray bar standing in for text that's still loading. */
export function SkeletonBar({ className }: { className: string }) {
  return <span aria-hidden="true" className={`block animate-pulse rounded bg-ink-800 motion-reduce:animate-none ${className}`} />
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
  return Array.from({ length: count }, (_, i) => <Skeleton key={`skeleton-${i}`} />)
}

function SkeletonCard() {
  return (
    <li data-skeleton aria-hidden="true" className="flex flex-col overflow-hidden rounded-xl border-2 border-ink-800 bg-ink-900">
      <SkeletonBar className="aspect-[460/215] w-full rounded-none" />
      <div className="h-14 border-y border-ink-800" />
      <div className="flex flex-1 flex-col gap-3 p-4">
        <SkeletonBar className="h-5 w-3/4" />
        <SkeletonBar className="h-3 w-1/3" />
        <SkeletonBar className="h-4 w-full" />
        <div className="mt-4 grid grid-cols-3 gap-2">
          <SkeletonBar className="h-8" />
          <SkeletonBar className="h-8" />
          <SkeletonBar className="h-8" />
        </div>
        <SkeletonBar className="h-3 w-4/5" />
        <SkeletonBar className="h-7 w-1/2" />
        <SkeletonBar className="h-3 w-1/4" />
      </div>
    </li>
  )
}

function SkeletonRow() {
  return (
    <li data-skeleton aria-hidden="true" className={`${COMPACT_GRID} border-l-4 border-l-ink-800 bg-ink-900 px-3 py-2`}>
      <span />
      <SkeletonBar className="aspect-[460/215] w-full" />
      <SkeletonBar className="h-4 w-2/3" />
      <SkeletonBar className="hidden h-4 w-3/4 lg:block" />
      <SkeletonBar className="hidden h-4 lg:block" />
      <SkeletonBar className="hidden h-4 lg:block" />
      <SkeletonBar className="hidden h-4 lg:block" />
      <SkeletonBar className="hidden h-6 w-4/5 rounded-full lg:block" />
      <span />
    </li>
  )
}
