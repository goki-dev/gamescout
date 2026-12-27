import { useQuery } from '@tanstack/react-query'
import { useId, useRef, useState, type PointerEvent } from 'react'
import { createPortal } from 'react-dom'
import type { PriceLow, StoreGame } from '../api/types'
import { loadHistory } from '../lib/historyMemory'
import { formatDate, formatMoney } from '../lib/format'
import { stepAt, stepPath, summarize, toSteps, type Step } from '../lib/priceChart'
import { ChartIcon, XIcon } from './icons'
import { StorePrices } from './StorePrices'

interface PriceHistoryProps {
  game: Pick<StoreGame, 'name' | 'itadId' | 'price' | 'storeDeals' | 'storeUrl'>
  allTimeLow: PriceLow | null
}

/** A button that opens a game's price chart and today's prices in other stores. The chart loads only when opened. */
export function PriceHistoryButton({ game, allTimeLow }: PriceHistoryProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [isOpen, setIsOpen] = useState(false)
  const titleId = useId()
  if (!game.itadId) return null

  function open() {
    setIsOpen(true)
    dialogRef.current?.showModal()
  }

  return (
    <>
      <button
        type="button"
        onClick={open}
        aria-label={`See price history of ${game.name}`}
        title="See price history"
        className="grid size-8 shrink-0 place-items-center rounded-md text-ink-400 hover:bg-white/5 hover:text-gold-300"
      >
        <ChartIcon className="size-4" />
      </button>
      {/* On the page, not in the card: a hovered card is drawn at double size (zoom: 2, crispHover.ts), which the
          dialog would inherit. */}
      {createPortal(
        <dialog
          ref={dialogRef}
          aria-labelledby={titleId}
          onClose={() => setIsOpen(false)}
          // React passes events from here up to the card, which would tilt it behind the dialog.
          onPointerMove={(e) => e.stopPropagation()}
          // A click on the dimmed area outside the box closes it.
          onClick={(e) => e.target === dialogRef.current && dialogRef.current?.close()}
          className="popup m-auto w-[min(44rem,calc(100vw-2rem))] rounded-xl border border-white/10 bg-ink-900 p-0 text-ink-200 backdrop:bg-ink-950/70 backdrop:backdrop-blur-sm"
        >
          <div className="flex items-start justify-between gap-3 px-5 pt-4">
            <h2 id={titleId} className="font-display text-lg font-bold text-ink-100">
              {game.name}
              <span className="block text-sm font-normal text-ink-400">Price on Steam over time</span>
            </h2>
            <button type="button" onClick={() => dialogRef.current?.close()} aria-label="Close" className="rounded-md p-1 text-ink-400 hover:text-ink-100">
              <XIcon className="size-5" />
            </button>
          </div>
          <div className="px-5 pb-5 pt-3">
            {isOpen && <Chart itadId={game.itadId} allTimeLow={allTimeLow} />}
            {isOpen && <StorePrices game={game} />}
          </div>
        </dialog>,
        document.body,
      )}
    </>
  )
}

const WIDTH = 640
const HEIGHT = 240
const PAD = { top: 14, right: 14, bottom: 26, left: 64 }

function Chart({ itadId, allTimeLow }: { itadId: string; allTimeLow: PriceLow | null }) {
  // From memory when the verdict already loaded it during this visit; otherwise Vercel's shared copy answers.
  const { data, isPending, isError } = useQuery({ queryKey: ['history', itadId], queryFn: () => loadHistory(itadId), staleTime: Infinity })
  const [hover, setHover] = useState<Step | null>(null)
  const [now] = useState(() => Date.now())
  const svgRef = useRef<SVGSVGElement>(null)

  if (isPending) return <div aria-hidden="true" className="aspect-[640/240] animate-pulse rounded-lg bg-ink-800/60" />
  if (isError) return <p className="text-sm text-ink-400">Couldn't load the price history. Try again later.</p>
  const steps = toSteps(data, now)
  const summary = summarize(steps)
  if (!summary) return <p className="text-sm text-ink-400">No price history for this game yet.</p>

  const currency = data[0].currency
  const money = (cents: number) => formatMoney(cents, currency)
  const t0 = summary.since
  const t1 = Math.max(now, t0 + 1)
  // From zero, so drops look as big as they are.
  const top = Math.max(summary.highest, allTimeLow?.priceCents ?? 0) * 1.08 || 1
  const x = (t: number) => PAD.left + ((t - t0) / (t1 - t0)) * (WIDTH - PAD.left - PAD.right)
  const y = (cents: number) => PAD.top + (1 - cents / top) * (HEIGHT - PAD.top - PAD.bottom)
  const line = stepPath(steps, x, y)
  const area = `${line}V${y(0)}H${x(t0)}Z`
  const years = yearTicks(t0, t1)

  function onPointerMove(e: PointerEvent<SVGSVGElement>) {
    const box = svgRef.current?.getBoundingClientRect()
    if (!box) return
    const px = ((e.clientX - box.left) / box.width) * WIDTH
    const t = t0 + ((px - PAD.left) / (WIDTH - PAD.left - PAD.right)) * (t1 - t0)
    setHover(t >= t0 && t <= t1 ? { t, cents: stepAt(steps, t)?.cents ?? steps[0].cents } : null)
  }

  const lows = [
    { label: 'Best ever', low: allTimeLow, className: 'text-gold-300' },
  ].filter((entry) => entry.low)

  return (
    <figure>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={`Price chart. ${describe(summary, money)}`}
        className="w-full touch-none select-none"
        onPointerMove={onPointerMove}
        onPointerLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id={`fill-${itadId}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--color-gold-300)" stopOpacity="0.22" />
            <stop offset="1" stopColor="var(--color-gold-300)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 0.5, 1].map((share) => (
          <g key={share}>
            <line x1={PAD.left} x2={WIDTH - PAD.right} y1={y(top * share)} y2={y(top * share)} stroke="rgb(255 255 255 / 0.07)" />
            <text x={PAD.left - 8} y={y(top * share)} dy="0.32em" textAnchor="end" className="fill-ink-500 text-[11px]">
              {money(Math.round((top * share) / 100) * 100)}
            </text>
          </g>
        ))}
        {years.map((t) => (
          <text key={t} x={x(t)} y={HEIGHT - 8} textAnchor="middle" className="fill-ink-500 text-[11px]">
            {new Date(t).getFullYear()}
          </text>
        ))}
        {lows.map(({ label, low, className }) => (
          <line key={label} x1={PAD.left} x2={WIDTH - PAD.right} y1={y(low!.priceCents)} y2={y(low!.priceCents)} strokeDasharray="4 4" className={`stroke-current ${className}`} strokeOpacity="0.7" />
        ))}
        <path d={area} fill={`url(#fill-${itadId})`} />
        <path d={line} fill="none" stroke="var(--color-gold-300)" strokeWidth="2" strokeLinejoin="round" />
        <circle cx={x(t1)} cy={y(summary.current)} r="4" fill="var(--color-gold-300)" />
        {hover && (
          <g>
            <line x1={x(hover.t)} x2={x(hover.t)} y1={PAD.top} y2={y(0)} stroke="rgb(255 255 255 / 0.25)" />
            <circle cx={x(hover.t)} cy={y(hover.cents)} r="4" fill="var(--color-ink-950)" stroke="var(--color-gold-300)" strokeWidth="2" />
          </g>
        )}
      </svg>
      <div className="mt-2 flex min-h-5 flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-xs">
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          {lows.map(({ label, low, className }) => (
            <span key={label} className="flex items-baseline gap-1.5 text-ink-400">
              <span aria-hidden="true" className={`inline-block w-4 border-t-2 border-dashed ${className}`} />
              {label}: -{low!.discountPercent}% at {money(low!.priceCents)}
            </span>
          ))}
        </div>
        {hover && (
          <span className="tabular-nums text-ink-100" aria-live="polite">
            {money(hover.cents)} on {formatDate(new Date(hover.t).toISOString())}
          </span>
        )}
      </div>
      <figcaption className="mt-3 text-sm text-ink-400">{describe(summary, money)}</figcaption>
    </figure>
  )
}

/** The chart in words, for the caption and screen readers. */
function describe(summary: NonNullable<ReturnType<typeof summarize>>, money: (cents: number) => string) {
  const since = formatDate(new Date(summary.since).toISOString())
  const changes = summary.changes === 1 ? '1 price change' : `${summary.changes} price changes`
  return `${changes} since ${since}. Lowest ${money(summary.lowest.cents)} on ${formatDate(new Date(summary.lowest.t).toISOString())}, highest ${money(summary.highest)}, now ${money(summary.current)}.`
}

/** January 1 of each year inside the chart, thinned so labels don't crowd. */
function yearTicks(t0: number, t1: number): number[] {
  const ticks: number[] = []
  for (let year = new Date(t0).getFullYear() + 1; year <= new Date(t1).getFullYear(); year++) ticks.push(Date.UTC(year, 0, 1))
  const every = Math.ceil(ticks.length / 8)
  return ticks.filter((_, i) => i % every === 0)
}
