/** Wraps an async function so at most `limit` calls run at once; the rest wait their turn. */
export function limitConcurrency<A extends unknown[], R>(run: (...args: A) => Promise<R>, limit: number) {
  const waiting: (() => void)[] = []
  let active = 0

  return async (...args: A): Promise<R> => {
    if (active >= limit) await new Promise<void>((resolve) => waiting.push(resolve))
    else active++
    try {
      return await run(...args)
    } finally {
      // Hand this slot straight to the next caller, if any.
      const next = waiting.shift()
      if (next) next()
      else active--
    }
  }
}
