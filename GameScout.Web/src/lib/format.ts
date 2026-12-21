const moneyFormatters = new Map<string, Intl.NumberFormat>()

/** Steam reports every currency as value × 100. */
export function formatMoney(cents: number, currency: string): string {
  let formatter = moneyFormatters.get(currency)
  if (!formatter) {
    try {
      formatter = new Intl.NumberFormat(undefined, { style: 'currency', currency })
    } catch {
      return `${(cents / 100).toFixed(2)} ${currency}`
    }
    moneyFormatters.set(currency, formatter)
  }
  return formatter.format(cents / 100)
}

const dateFormatter = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' })

export function formatDate(iso: string): string {
  return dateFormatter.format(new Date(iso))
}

const dateTimeFormatter = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})
const shortDateFormatter = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' })

const HOUR = 3_600_000
const DAY = 24 * HOUR

export interface Countdown {
  /** "in 9h", "in 2 days" or "Dec 17". */
  text: string
  /** Under 3 days left. */
  urgent: boolean
  /** Exact local date and time, for tooltips. */
  exact: string
}

/** Describes when a sale ends. Null when the date has already passed. */
export function formatCountdown(iso: string, now = Date.now()): Countdown | null {
  const end = new Date(iso)
  const left = end.getTime() - now
  // Also false for a missing or invalid date, which would make the formatters throw.
  if (!(left > 0)) return null

  const text =
    left < DAY
      ? `in ${Math.max(1, Math.floor(left / HOUR))}h`
      : left < 3 * DAY
        ? `in ${Math.floor(left / DAY)} day${left < 2 * DAY ? '' : 's'}`
        : shortDateFormatter.format(end)

  return { text, urgent: left < 3 * DAY, exact: dateTimeFormatter.format(end) }
}

const relativeFormatter = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' })

export function formatRelative(iso: string, now = Date.now()): string {
  const seconds = Math.round((new Date(iso).getTime() - now) / 1000)
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
  ]
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) return relativeFormatter.format(Math.round(seconds / size), unit)
  }
  return 'just now'
}
