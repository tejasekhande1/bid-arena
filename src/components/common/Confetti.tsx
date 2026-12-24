import { useEffect, useRef } from 'react'

interface ConfettiProps {
  colours: string[]
  // Pieces fired from each bottom corner.
  pieces?: number
}

interface Piece {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  spin: number
  angle: number
  colour: string
}

const GRAVITY = 0.32
const DRAG = 0.985
const LIFETIME_MS = 3200

// Two bursts of paper from the bottom corners, in the given colours. Drawn on a canvas so a
// few hundred pieces stay smooth on the projector laptop.
export function Confetti({ colours, pieces = 110 }: ConfettiProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const scale = window.devicePixelRatio || 1
    const width = window.innerWidth
    const height = window.innerHeight
    canvas.width = width * scale
    canvas.height = height * scale
    ctx.scale(scale, scale)

    const burst = (fromLeft: boolean): Piece[] =>
      Array.from({ length: pieces }, () => {
        const angle = ((fromLeft ? -60 : -120) + (Math.random() - 0.5) * 40) * (Math.PI / 180)
        const speed = (0.55 + Math.random() * 0.45) * height * 0.035
        return {
          x: fromLeft ? 0 : width,
          y: height,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 6 + Math.random() * 8,
          spin: (Math.random() - 0.5) * 0.4,
          angle: Math.random() * Math.PI,
          colour: colours[Math.floor(Math.random() * colours.length)],
        }
      })
    const all = [...burst(true), ...burst(false)]
    const began = performance.now()
    let frame = 0

    const draw = (time: number) => {
      const age = time - began
      ctx.clearRect(0, 0, width, height)
      ctx.globalAlpha = Math.max(0, Math.min(1, (LIFETIME_MS - age) / 800))
      for (const piece of all) {
        piece.vx *= DRAG
        piece.vy = piece.vy * DRAG + GRAVITY
        piece.x += piece.vx
        piece.y += piece.vy
        piece.angle += piece.spin
        ctx.save()
        ctx.translate(piece.x, piece.y)
        ctx.rotate(piece.angle)
        ctx.fillStyle = piece.colour
        // Squash by the angle so each piece seems to flip as it falls.
        ctx.fillRect(-piece.size / 2, -piece.size / 4, piece.size, (piece.size / 2) * Math.cos(piece.angle * 2))
        ctx.restore()
      }
      if (age < LIFETIME_MS) frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [colours, pieces])

  return <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 z-50 h-full w-full" aria-hidden="true" />
}
