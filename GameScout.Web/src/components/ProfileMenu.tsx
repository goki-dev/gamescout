import { type KeyboardEvent, useCallback, useRef, useState } from 'react'
import { useClickOutside } from '../hooks/useClickOutside'
import { useProfile } from '../hooks/useProfile'
import { CopySteamId } from './CopySteamId'
import { ChevronDownIcon, ExternalLinkIcon, LogOutIcon, SwitchIcon, UserIcon } from './icons'
import { SkeletonBar } from './Skeletons'
import { SteamIdForm } from './SteamIdForm'

interface ProfileMenuProps {
  steamId: string | null
  onChange: (steamId: string | null) => void
}

const ITEM =
  'flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm text-ink-200 hover:bg-white/10 hover:text-ink-100 focus-visible:bg-white/10 focus-visible:outline-none'

/** Top-right corner: asks for a Steam ID, then shows whose wishlist this is. */
export function ProfileMenu({ steamId, onChange }: ProfileMenuProps) {
  const [open, setOpen] = useState<'menu' | 'form' | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  useClickOutside(containerRef, useCallback(() => setOpen(null), []))

  function choose(next: string | null) {
    onChange(next)
    setOpen(null)
    buttonRef.current?.focus()
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key !== 'Escape' || !open) return
    setOpen(null)
    buttonRef.current?.focus()
  }

  return (
    <div className="flex min-w-0 flex-col items-end gap-0.5">
      <div ref={containerRef} onKeyDown={handleKeyDown} className="relative max-w-full">
        <button
          ref={buttonRef}
          type="button"
          aria-expanded={open !== null}
          onClick={() => setOpen(open ? null : steamId ? 'menu' : 'form')}
          className={`flex max-w-full items-center gap-2 rounded-lg border py-1.5 pl-1.5 text-sm font-medium text-ink-100 [text-shadow:0_1px_3px_rgb(0_0_0/0.9)] hover:bg-white/10 ${
            steamId ? 'border-transparent pr-0.5' : 'border-white/30 pr-2'
          }`}
        >
          {steamId ? <Profile steamId={steamId} /> : <Account name="Add Steam ID" avatarUrl={null} />}
          <ChevronDownIcon className={`size-4 shrink-0 text-ink-200 ${open ? 'rotate-180' : ''}`} />
        </button>

        {open && (
          <div
            className={`menu-in absolute right-0 top-full z-30 mt-1.5 rounded-xl border border-white/10 bg-ink-900/90 shadow-2xl shadow-black/60 backdrop-blur-xl ${
              open === 'form' ? 'w-[min(20rem,calc(100vw-2rem))]' : 'w-48 p-1.5'
            }`}
          >
            {open === 'form' ? (
              <SteamIdForm onSubmit={choose} />
            ) : (
              <>
                <a href={`https://steamcommunity.com/profiles/${steamId}/`} target="_blank" rel="noreferrer" className={ITEM}>
                  <ExternalLinkIcon className="size-4 text-ink-400" /> Steam profile
                </a>
                <button type="button" onClick={() => setOpen('form')} className={ITEM}>
                  <SwitchIcon className="size-4 text-ink-400" /> Change account
                </button>
                <div className="mx-2.5 my-1.5 border-t border-white/10" />
                <button type="button" onClick={() => choose(null)} className={`${ITEM} hover:text-rose-300`}>
                  <LogOutIcon className="size-4 text-ink-400" /> Remove Steam ID
                </button>
              </>
            )}
          </div>
        )}
      </div>
      {steamId && <CopySteamId key={steamId} steamId={steamId} />}
    </div>
  )
}

function Profile({ steamId }: { steamId: string }) {
  const { data, isPending } = useProfile(steamId)
  // The wishlist works without a profile, so if Steam won't send it, show a plain name instead of an error.
  return <Account name={data?.name ?? (isPending ? null : 'Steam user')} avatarUrl={data?.avatarUrl ?? null} />
}

/** `name` is null while it loads. */
function Account({ name, avatarUrl }: { name: string | null; avatarUrl: string | null }) {
  return (
    <>
      {avatarUrl ? (
        <img src={avatarUrl} alt="" className="size-8 shrink-0 rounded" />
      ) : (
        <span className="grid size-8 shrink-0 place-items-center rounded bg-white/10 text-ink-200">
          <UserIcon className="size-5" />
        </span>
      )}
      {name ? (
        <span className="max-w-48 truncate">{name}</span>
      ) : (
        <>
          <SkeletonBar className="h-4 w-20" />
          <span className="sr-only">Loading your Steam profile</span>
        </>
      )}
    </>
  )
}
