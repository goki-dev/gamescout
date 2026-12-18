import { useEffect, useRef } from 'react'

const GRAINS_PER_SECOND = 110
/** How far the canvas reaches past the card on every side, in pixels: room for the dust. */
const MARGIN = 56

interface Grain {
  x: number
  y: number
  /** Pixels per second. */
  speedX: number
  speedY: number
  size: number
  age: number
  /** Seconds. */
  life: number
  /** Where in its sway and twinkle the grain starts, so they don't move in step. */
  phase: number
  isGlint: boolean
}

const between = (min: number, max: number) => min + Math.random() * (max - min)

/** A grain that comes loose somewhere along the card's edges and drifts away from it. */
function createGrain(width: number, height: number): Grain {
  const outward = between(8, 24)
  const along = between(-7, 7)
  // Behind the edge, so grains appear from under the card.
  const inset = between(0, 8)
  const isSide = Math.random() < height / (width + height)
  const direction = Math.random() < 0.5 ? -1 : 1
  const edge = (length: number) => (direction < 0 ? inset : length - inset)
  return {
    x: MARGIN + (isSide ? edge(width) : between(0, width)),
    y: MARGIN + (isSide ? between(0, height) : edge(height)),
    speedX: isSide ? outward * direction : along,
    speedY: isSide ? along : outward * direction,
    size: Math.random() ** 2 * 0.7 + 0.35,
    age: 0,
    life: between(1.2, 2.4),
    phase: between(0, Math.PI * 2),
    isGlint: Math.random() < 0.06,
  }
}

function draw(ctx: CanvasRenderingContext2D, grain: Grain, color: string) {
  const { phase, size, age, life, isGlint } = grain
  const x = grain.x + Math.sin(age * 1.8 + phase) * 3
  const fade = Math.min(1, age / 0.25) * (1 - age / life) ** 0.7
  const alpha = fade * (0.5 + 0.3 * Math.sin(age * 9 + phase))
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
    const arm = size * 2 + 1.5
    ctx.fillRect(x - arm, grain.y - 0.25, arm * 2, 0.5)
    ctx.fillRect(x - 0.25, grain.y - arm, 0.5, arm * 2)
  }
}

/**
 * Dust in the rarity color that drifts out from a card's edges while the mouse is over it. Goes directly inside the card's <li>,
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
      const width = canvas.clientWidth - MARGIN * 2
      const height = canvas.clientHeight - MARGIN * 2
      if (isOver) {
        for (due += seconds * GRAINS_PER_SECOND; due >= 1; due--) grains.push(createGrain(width, height))
      }
      ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight)
      for (const grain of grains) {
        grain.age += seconds
        grain.x += grain.speedX * seconds
        grain.y += grain.speedY * seconds
        if (grain.age < grain.life) draw(ctx, grain, color)
      }
      grains = grains.filter((grain) => grain.age < grain.life)
      // Dust already in the air fades before the loop stops.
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
      className="pointer-events-none absolute"
      style={{ left: -MARGIN, top: -MARGIN, width: `calc(100% + ${MARGIN * 2}px)`, height: `calc(100% + ${MARGIN * 2}px)` }}
    />
  )
}
