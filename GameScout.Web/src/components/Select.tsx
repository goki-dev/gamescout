import { type KeyboardEvent, useCallback, useId, useRef, useState } from 'react'
import { useClickOutside } from '../hooks/useClickOutside'
import { CheckIcon, ChevronDownIcon } from './icons'

interface SelectProps<T extends string> {
  label: string
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
}

/** A dropdown list that can be styled, unlike the browser's own. Works with the same keys. */
export function Select<T extends string>({ label, value, options, onChange }: SelectProps<T>) {
  const [open, setOpen] = useState(false)
  /** The highlighted option, which isn't chosen until Enter or a click. */
  const [active, setActive] = useState(0)
  const containerRef = useRef<HTMLDivElement>(null)
  const id = useId()
  useClickOutside(containerRef, useCallback(() => setOpen(false), []))

  const selected = options.findIndex((option) => option.value === value)

  function show() {
    setActive(Math.max(0, selected))
    setOpen(true)
  }

  function choose(index: number) {
    setOpen(false)
    if (index !== selected) onChange(options[index].value)
  }

  function handleKeyDown(event: KeyboardEvent) {
    const { key } = event
    if (key === 'Tab') return setOpen(false)
    if (event.ctrlKey || event.metaKey || event.altKey) return

    const last = options.length - 1
    if (!open) {
      if (!['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(key)) return
      show()
    } else if (key === 'ArrowDown') setActive(Math.min(last, active + 1))
    else if (key === 'ArrowUp') setActive(Math.max(0, active - 1))
    else if (key === 'Home') setActive(0)
    else if (key === 'End') setActive(last)
    else if (key === 'Enter' || key === ' ') choose(active)
    else if (key === 'Escape') setOpen(false)
    else {
      // Typing a letter jumps to the next option that starts with it.
      const starts = (index: number) => options[index % options.length].label.toLowerCase().startsWith(key.toLowerCase())
      const offset = options.findIndex((_, i) => starts(active + 1 + i))
      if (offset === -1) return
      setActive((active + 1 + offset) % options.length)
    }
    event.preventDefault()
  }

  return (
    <div ref={containerRef} className="relative w-36">
      <button
        type="button"
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-activedescendant={open ? `${id}-${active}` : undefined}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={handleKeyDown}
        className="flex w-full items-center justify-between gap-2 rounded-lg border border-ink-700 bg-ink-900 py-1.5 pl-2.5 pr-2 text-ink-200 hover:border-ink-600 focus-visible:border-gold-400/70 focus-visible:outline-2 focus-visible:outline-gold-400/30"
      >
        <span className="truncate">{options[selected]?.label}</span>
        <ChevronDownIcon className="size-4 shrink-0 text-ink-400" />
      </button>

      {open && (
        <ul id={`${id}-list`} role="listbox" aria-label={label} className="popup absolute inset-x-0 top-full z-30 mt-1.5 p-1">
          {options.map((option, index) => (
            <li
              key={option.value}
              id={`${id}-${index}`}
              role="option"
              aria-selected={index === selected}
              // Keeps focus on the button, where the keys are handled.
              onMouseDown={(event) => event.preventDefault()}
              onMouseMove={() => setActive(index)}
              onClick={() => choose(index)}
              className={`flex cursor-default items-center justify-between gap-2 rounded-md px-2 py-1.5 ${
                index === active ? 'bg-white/10 text-ink-100' : 'text-ink-200'
              }`}
            >
              {option.label}
              {index === selected && <CheckIcon className="size-4 shrink-0 text-gold-300" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
