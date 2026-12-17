import { type FormEvent, useState } from 'react'
import { parseSteamId } from '../lib/steamId'

export function SteamIdForm({ onSubmit }: { onSubmit: (steamId: string) => void }) {
  const [value, setValue] = useState('')
  const [invalid, setInvalid] = useState(false)

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const steamId = parseSteamId(value)
    if (steamId) onSubmit(steamId)
    else setInvalid(true)
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3 p-4">
      <label htmlFor="steam-id" className="font-semibold text-ink-100">
        Steam ID or friend code
      </label>
      <input
        id="steam-id"
        autoFocus
        value={value}
        onChange={(e) => {
          setValue(e.target.value)
          setInvalid(false)
        }}
        autoComplete="off"
        spellCheck={false}
        aria-invalid={invalid}
        aria-describedby="steam-id-help"
        className="w-full rounded-md border border-ink-700 bg-ink-950 px-3 py-2 text-ink-100 focus:border-gold-400/70 focus:outline-none"
      />
      {invalid && (
        <p role="alert" className="text-sm text-rose-300">
          That isn't a Steam ID or friend code. A Steam ID has 17 digits, and a friend code has up to 10.
        </p>
      )}
      <button type="submit" className="rounded-md bg-gold-500 px-4 py-2 font-semibold text-ink-950 hover:bg-gold-400">
        Show my wishlist
      </button>
      <p id="steam-id-help" className="text-xs leading-relaxed text-ink-400">
        Find your friend code in Steam under Friends, then Add a Friend. Game details must be Public in your Steam
        privacy settings. GameScout only remembers your ID in this browser.
      </p>
    </form>
  )
}
