// When Steam's prices change. Used by the functions and by the site, so both keep prices for the same time.

/** Steam changes prices at 10:00 AM Pacific; the extra minutes give it time to finish. */
const UPDATE_MINUTE_OF_DAY = 10 * 60 + 5

const pacificClock = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Los_Angeles',
  hour: 'numeric',
  minute: 'numeric',
  hourCycle: 'h23',
})

function isUpdateTime(/** @type {number} */ time) {
  const parts = pacificClock.formatToParts(time)
  const value = (/** @type {string} */ type) => Number(parts.find((p) => p.type === type)?.value)
  return value('hour') * 60 + value('minute') === UPDATE_MINUTE_OF_DAY
}

/** The next 10:05 AM Pacific after `now`, in milliseconds. */
export function nextPriceUpdate(now = Date.now()) {
  // Stepping through real time in 5-minute ticks gets daylight saving changes right.
  const step = 5 * 60_000
  let time = Math.floor(now / step) * step + step
  while (!isUpdateTime(time)) time += step
  return time
}

/** Whole seconds until Steam's next price change: how long a price may be kept. */
export function secondsUntilPriceUpdate(now = Date.now()) {
  return Math.ceil((nextPriceUpdate(now) - now) / 1000)
}
