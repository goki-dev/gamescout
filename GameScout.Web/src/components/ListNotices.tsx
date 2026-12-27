/** Messages above a list that has games: busy and retrying, or an error that didn't stop it. */
export function ListNotices({ isWaitingOnLimit, error }: { isWaitingOnLimit: boolean; error: Error | null }) {
  return (
    <>
      {isWaitingOnLimit && (
        <p role="status" className="rounded-md border border-gold-400/30 bg-gold-400/10 px-3 py-2 text-sm text-gold-300">
          Busy right now, retrying shortly. Prices and verdicts will fill in by themselves.
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
          {error.message}
        </p>
      )}
    </>
  )
}
