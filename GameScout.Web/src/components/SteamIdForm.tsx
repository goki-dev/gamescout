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
    <form onSubmit={handleSubmit} noValidate className="mx-auto flex w-full max-w-lg flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900 p-6">
      <label htmlFor="steam-id" className="text-lg font-semibold text-slate-100">
        Enter your Steam ID or friend code
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id="steam-id"
          value={value}
          onChange={(e) => {
            setValue(e.target.value)
            setInvalid(false)
          }}
          placeholder="Steam ID or friend code"
          autoComplete="off"
          spellCheck={false}
          aria-invalid={invalid}
          aria-describedby="steam-id-help"
          className="min-w-0 flex-1 rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 placeholder:text-slate-500 focus:border-teal-400/70 focus:outline-none"
        />
        <button type="submit" className="rounded-md bg-teal-500 px-4 py-2 font-semibold text-slate-950 hover:bg-teal-400">
          Show my wishlist
        </button>
      </div>
      {invalid && (
        <p role="alert" className="text-sm text-rose-300">
          That isn't a Steam ID or friend code. A Steam ID has 17 digits, and a friend code has up to 10.
        </p>
      )}
      <p id="steam-id-help" className="text-sm text-slate-400">
        Your friend code is in Steam under Friends → Add a Friend. Your Steam ID is under your account name → Account
        details. In your Steam privacy settings, Game details must be Public. GameScout only remembers your ID in this
        browser.
      </p>
    </form>
  )
}
