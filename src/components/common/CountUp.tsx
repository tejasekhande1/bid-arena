import { useEffect, useRef, useState } from 'react'

interface CountUpProps {
  value: number
  // Milliseconds from the old value to the new one.
  duration?: number
}

// A number that rolls up (or down) to its new value, like a scoreboard.
export function CountUp({ value, duration = 450 }: CountUpProps) {
  const [shown, setShown] = useState(value)
  const from = useRef(value)

  useEffect(() => {
    const start = from.current
    if (start === value || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      from.current = value
      setShown(value)
      return
    }
    const began = performance.now()
    let frame = 0
    const step = (time: number) => {
      const progress = Math.min(1, (time - began) / duration)
      const eased = 1 - (1 - progress) ** 3
      const current = Math.round(start + (value - start) * eased)
      from.current = current
      setShown(current)
      if (progress < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [value, duration])

  return <>{shown}</>
}
