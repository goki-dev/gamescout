import type { PricePoint } from '../api/types'

/** One step of the chart: the price from `t` until the next step. */
export interface Step {
  t: number
  cents: number
}

/**
 * A history as steps in time order, without repeats, ending now at the latest price. ITAD lists a change whenever any
 * price detail changes, so the same price can appear twice in a row.
 */
export function toSteps(points: PricePoint[], now = Date.now()): Step[] {
  const sorted = [...points].sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
  const steps: Step[] = []
  for (const point of sorted) {
    const t = Date.parse(point.at)
    if (Number.isNaN(t) || t > now) continue
    if (steps.at(-1)?.cents === point.priceCents) continue
    steps.push({ t, cents: point.priceCents })
  }
  const last = steps.at(-1)
  if (last && last.t < now) steps.push({ t: now, cents: last.cents })
  return steps
}

/** An SVG path that holds each price flat until the next change, then jumps. */
export function stepPath(steps: Step[], x: (t: number) => number, y: (cents: number) => number): string {
  if (steps.length === 0) return ''
  let path = `M${x(steps[0].t).toFixed(1)},${y(steps[0].cents).toFixed(1)}`
  for (const step of steps.slice(1)) path += `H${x(step.t).toFixed(1)}V${y(step.cents).toFixed(1)}`
  return path
}

/** The price in effect at a moment. */
export function stepAt(steps: Step[], t: number): Step | null {
  let found: Step | null = null
  for (const step of steps) {
    if (step.t > t) break
    found = step
  }
  return found
}

export interface HistorySummary {
  since: number
  changes: number
  lowest: Step
  highest: number
  current: number
}

/** What the chart shows, in numbers, for the caption and screen readers. */
export function summarize(steps: Step[]): HistorySummary | null {
  if (steps.length === 0) return null
  // The last step only extends the latest price to now; it isn't a change.
  const changes = steps.length > 1 ? steps.length - 2 : 0
  const real = steps.length > 1 ? steps.slice(0, -1) : steps
  const lowest = real.reduce((low, step) => (step.cents < low.cents ? step : low))
  return {
    since: steps[0].t,
    changes,
    lowest,
    highest: Math.max(...real.map((step) => step.cents)),
    current: steps.at(-1)!.cents,
  }
}
