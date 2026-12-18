import { useEffect, useState } from 'react'

/** The Steam ID in small print. Clicking it copies it. */
export function CopySteamId({ steamId }: { steamId: string }) {
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(''), 2000)
    return () => clearTimeout(timer)
  }, [message])

  async function copy() {
    try {
      await navigator.clipboard.writeText(steamId)
      setMessage('Copied')
    } catch {
      setMessage("Couldn't copy")
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      title="Copy Steam ID"
      aria-label={`Copy Steam ID ${steamId}`}
      className="relative rounded px-1 py-0.5 text-[11px] tabular-nums text-ink-300 [text-shadow:0_1px_3px_rgb(0_0_0/0.9)] hover:text-ink-100"
    >
      {/* Hidden rather than replaced, so the button keeps its width. */}
      <span className={message ? 'invisible' : undefined}>{steamId}</span>
      <span role="status" className="absolute inset-0 grid place-items-center text-gold-300">
        {message}
      </span>
    </button>
  )
}
