import { type FormEvent, useState } from 'react'
import { api } from '../api/client'
import { parseProfileName, parseSteamId } from '../lib/steamId'

export function SteamIdForm({ onSubmit }: { onSubmit: (steamId: string) => void }) {
  const [value, setValue] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isChecking, setIsChecking] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const steamId = parseSteamId(value)
    if (steamId) return onSubmit(steamId)

    const name = parseProfileName(value)
    if (!name) {
      setError("That isn't a Steam ID, friend code or profile name. Profile names use only letters, numbers, - and _.")
      return
    }
    // Anything else could be a custom profile address, which only Steam can turn into an ID.
    setIsChecking(true)
    try {
      onSubmit((await api.resolveProfileName(name)).steamId)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't check that profile name. Try again.")
    } finally {
      setIsChecking(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3 p-4">
      <label htmlFor="steam-id" className="font-semibold text-ink-100">
        Steam ID, friend code or profile name
      </label>
      <input
        id="steam-id"
        autoFocus
        value={value}
        onChange={(e) => {
          setValue(e.target.value)
          setError(null)
        }}
        placeholder="e.g. 22202 or gabelogannewell"
        autoComplete="off"
        spellCheck={false}
        aria-invalid={error !== null}
        aria-describedby="steam-id-help"
        className="w-full rounded-md border border-ink-700 bg-ink-950 px-3 py-2 text-ink-100 placeholder:text-ink-600 focus:border-gold-400/70 focus:outline-none"
      />
      {error && (
        <p role="alert" className="text-sm text-rose-300">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={isChecking}
        className="rounded-md bg-gold-500 px-4 py-2 font-semibold text-ink-950 hover:bg-gold-400 disabled:opacity-60"
      >
        {isChecking ? 'Finding your profile…' : 'Show my wishlist'}
      </button>
      <p id="steam-id-help" className="text-xs leading-relaxed text-ink-400">
        Paste your Steam profile link, or enter your 17-digit Steam ID, your friend code (in Steam under Friends, then
        Add a Friend) or your profile name, the part after steamcommunity.com/id/. Game details must be Public in your
        Steam privacy settings. GameScout only remembers your ID in this browser.
      </p>
    </form>
  )
}
