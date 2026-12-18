import { useEffect, useState } from 'react'
import type { StoreGame } from '../api/types'
import './parallax.css'

const EFFECTS = [
  { id: 'off', label: 'Off', note: 'GameScout as it is now.' },
  { id: 'window', label: '1. Artwork window', note: 'Every picture drifts inside its frame as you scroll.' },
  { id: 'rarity', label: '2. Depth by rarity', note: 'Legendary drifts the most, then Epic and Rare. Other cards stay still.' },
  { id: 'background', label: '3. Drifting background', note: 'The glow and gold specks move slower than the cards.' },
  { id: 'hero', label: '4. Hero header', note: 'The first game on sale fills the top and scrolls away slower than the list.' },
  { id: 'columns', label: '5. Floating columns', note: 'Columns scroll at different speeds. Needs a wide screen with three columns.' },
  { id: 'combo', label: '1 + 2 together', note: 'My pick: a gentle drift on every picture, strongest on Legendary.' },
] as const

const fromHash = () => EFFECTS.find((effect) => `#${effect.id}` === location.hash)?.id ?? 'combo'

export function useParallaxDemo() {
  const [effect, setEffect] = useState<string>(fromHash)

  useEffect(() => {
    document.documentElement.dataset.parallax = effect
    history.replaceState(null, '', `#${effect}`)
  }, [effect])

  useEffect(() => {
    const still = matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => document.documentElement.style.setProperty('--y', `${still.matches ? 0 : scrollY}px`)
    update()
    addEventListener('scroll', update, { passive: true })
    return () => removeEventListener('scroll', update)
  }, [])

  return [effect, setEffect] as const
}

export function ParallaxBackdrop({ effect, game }: { effect: string; game?: StoreGame }) {
  const [failedId, setFailedId] = useState<number | null>(null)
  if (effect === 'background') {
    return (
      <div className="demo-sky" aria-hidden="true">
        <div className="demo-glow" />
        <div className="demo-specks far" />
        <div className="demo-specks near" />
      </div>
    )
  }
  if (effect === 'hero' && game) {
    const wide = `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${game.appId}/library_hero.jpg`
    return (
      <div className="demo-hero" aria-hidden="true">
        <img src={failedId === game.appId ? (game.headerImageUrl ?? '') : wide} alt="" onError={() => setFailedId(game.appId)} />
      </div>
    )
  }
  return null
}

export function ParallaxSwitcher({ effect, onChange }: { effect: string; onChange: (effect: string) => void }) {
  const [strength, setStrength] = useState(1)
  const current = EFFECTS.find((e) => e.id === effect)
  const isStill = matchMedia('(prefers-reduced-motion: reduce)').matches
  const isSupported = CSS.supports('animation-timeline: view()')
  const warning = isStill
    ? 'Your device is set to reduce motion, so every effect is off.'
    : !isSupported && ['window', 'rarity', 'columns', 'combo'].includes(effect)
      ? "This browser can't show this effect yet. Update it, or try another browser."
      : null

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-ink-700 bg-ink-900/95 px-4 py-3 shadow-2xl shadow-black">
      <div className="mx-auto flex max-w-6xl flex-col gap-2">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Parallax effect">
          {EFFECTS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={effect === id}
              onClick={() => onChange(id)}
              className={`rounded-md border px-2.5 py-1.5 text-xs font-medium sm:text-sm ${
                effect === id ? 'border-gold-400 bg-gold-400 text-ink-950' : 'border-ink-700 text-ink-200 hover:border-ink-500'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-xs sm:text-sm">
          <p className={warning ? 'text-gold-300' : 'text-ink-300'}>{warning ?? current?.note}</p>
          <label className="flex items-center gap-2 text-ink-400">
            Strength
            <input
              type="range"
              min="0.5"
              max="2"
              step="0.1"
              value={strength}
              onChange={(e) => {
                setStrength(Number(e.target.value))
                document.documentElement.style.setProperty('--strength', e.target.value)
              }}
              className="w-28 accent-gold-400"
            />
            <span className="w-10 tabular-nums">{Math.round(strength * 100)}%</span>
          </label>
        </div>
      </div>
    </div>
  )
}
