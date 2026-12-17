import { ApiError } from '../api/client.ts'

// When to try a failed request again. ITAD allows 1,000 requests per 5 minutes, shared by every visitor, so when it
// says no (429), waiting a while usually works. Other 4xx errors won't change by retrying.

/** Enough waits to outlast ITAD's 5-minute window: about 15 + 30 + 60 + 120 + 120 seconds. */
const RATE_LIMIT_RETRIES = 5
const FIRST_RATE_LIMIT_WAIT = 15_000
const LONGEST_RATE_LIMIT_WAIT = 120_000
/** Spreads out retries, so the games on screen don't all ask again at the same moment. */
const RATE_LIMIT_JITTER = 5_000

export function isRateLimited(error: unknown): boolean {
  return error instanceof ApiError && error.status === 429
}

export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (isRateLimited(error)) return failureCount < RATE_LIMIT_RETRIES
  if (error instanceof ApiError && error.status >= 400 && error.status < 500) return false
  // Network and server errors: once.
  return failureCount < 1
}

/** Milliseconds to wait before retry number `attempt` (0 for the first). */
export function retryDelay(attempt: number, error: unknown, random = Math.random): number {
  if (isRateLimited(error)) {
    return Math.min(FIRST_RATE_LIMIT_WAIT * 2 ** attempt, LONGEST_RATE_LIMIT_WAIT) + Math.round(random() * RATE_LIMIT_JITTER)
  }
  return Math.min(1000 * 2 ** attempt, 30_000)
}

/** True while a query is waiting to retry after being rate limited. */
export function isWaitingOnLimit(query: { fetchStatus: string; failureReason: unknown }): boolean {
  return query.fetchStatus === 'fetching' && isRateLimited(query.failureReason)
}
