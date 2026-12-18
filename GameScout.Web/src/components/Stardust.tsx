import { useEffect, useRef } from 'react'

const GRAINS_PER_SECOND = 120
/** How far the canvas reaches past the card, in pixels: room for dust beside and below it. */
const SIDE = 24
const BELOW = 200

interface Grain {
  x: number
  y: number
  /** Pixels per second. */
  fall: number
  drift: number
  size: number
  age: number
  /** Seconds. */
  life: number
  /** Where in its sway and twinkle the grain starts, so they don't move in step. */
  phase: number
  isGlint: boolean
}

const between = (min: number, max: number) => min + Math.random() * (max - min)

/** A grain that comes loose from the bottom edge of the card, or sometimes from its sides. */
function createGrain(width: number, height: number): Grain {
  const fromSide = Math.random() < 0.35
  const isLeft = Math.random() < 0.5
  return {
    x: SIDE + (fromSide ? (isLeft ? between(-4, 3) : width + between(-3, 4)) : between(0, width)),
    y: fromSide ? between(height * 0.15, height) : height - between(4, 12),
    fall: between(14, 46),
    drift: fromSide ? between(2, 8) * (isLeft ? -1 : 1) : between(-6, 6),
    size: Math.random() ** 2 * 1.7 + 0.6,
    age: 0,
    life: between(1.6, 3.2),
    phase: between(0, Math.PI * 2),
    isGlint: Math.random() < 0.12,
  }
}

function draw(ctx: CanvasRenderingContext2D, grain: Grain, color: string) {
  const { phase, size, age, life, isGlint } = grain
  const x = grain.x + Math.sin(age * 1.8 + phase) * 5
  const fade = Math.min(1, age / 0.25) * (1 - age / life) ** 0.7
  const alpha = fade * (0.65 + 0.35 * Math.sin(age * 9 + phase))
  const circle = (radius: number) => {
    ctx.beginPath()
    ctx.arc(x, grain.y, radius, 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.fillStyle = color
  ctx.globalAlpha = alpha * 0.2
  circle(size * 3.2)
  ctx.globalAlpha = alpha
  circle(size)
  ctx.fillStyle = '#fff8dc'
  circle(size * 0.55)
  if (isGlint) {
    const arm = size * 2 + 3
    ctx.fillRect(x - arm, grain.y - 0.35, arm * 2, 0.7)
    ctx.fillRect(x - 0.35, grain.y - arm, 0.7, arm * 2)
  }
}

/**
 * Dust in the rarity color that falls from a card while the mouse is over it. Goes directly inside the card's <li>,
 * before the card, so the dust comes out from behind it.
 */
export function Stardust() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const card = canvas?.parentElement
    const ctx = canvas?.getContext('2d')
    if (!canvas || !card || !ctx) return

    let grains: Grain[] = []
    let frame = 0
    let last = 0
    let due = 0
    let isOver = false
    let color = ''

    const tick = (now: number) => {
      // After a pause, such as a hidden tab, carry on instead of catching up.
      const seconds = Math.min(0.05, (now - last) / 1000)
      last = now
      const width = canvas.clientWidth - SIDE * 2
      const height = canvas.clientHeight - BELOW
      if (isOver) {
        for (due += seconds * GRAINS_PER_SECOND; due >= 1; due--) grains.push(createGrain(width, height))
      }
      ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight)
      for (const grain of grains) {
        grain.age += seconds
        grain.fall += seconds * 14
        grain.y += grain.fall * seconds
        grain.x += grain.drift * seconds
        if (grain.age < grain.life) draw(ctx, grain, color)
      }
      grains = grains.filter((grain) => grain.age < grain.life)
      // Dust already in the air lands before the loop stops.
      frame = isOver || grains.length > 0 ? requestAnimationFrame(tick) : 0
    }

    const start = ({ pointerType }: PointerEvent) => {
      if (pointerType !== 'mouse' || matchMedia('(prefers-reduced-motion: reduce)').matches) return
      isOver = true
      if (frame) return
      color = getComputedStyle(card).getPropertyValue('--rarity')
      const scale = Math.min(2, devicePixelRatio)
      canvas.width = canvas.clientWidth * scale
      canvas.height = canvas.clientHeight * scale
      ctx.scale(scale, scale)
      ctx.globalCompositeOperation = 'lighter'
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }
    const stop = () => {
      isOver = false
    }
    card.addEventListener('pointerenter', start)
    card.addEventListener('pointerleave', stop)
    return () => {
      card.removeEventListener('pointerenter', start)
      card.removeEventListener('pointerleave', stop)
      cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute top-0"
      style={{ left: -SIDE, width: `calc(100% + ${SIDE * 2}px)`, height: `calc(100% + ${BELOW}px)` }}
    />
  )
}
