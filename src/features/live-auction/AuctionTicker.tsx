import type { CSSProperties } from 'react'
import type { Team } from '../../types/tournament.ts'
import type { TickerItem } from '../../utils/auctionStats.ts'

interface AuctionTickerProps {
  items: TickerItem[]
  teams: Map<string, Team>
}

// Seconds each item stays on screen as it scrolls past, so the speed is the same however
// many items there are.
const SECONDS_PER_ITEM = 5
// One copy needs to be wider than the screen, or a gap shows before the loop; a short list
// is repeated until it has at least this many items.
const MIN_ITEMS_PER_COPY = 8

// TV-style strip of running stats along the bottom of the auction screen.
export function AuctionTicker({ items, teams }: AuctionTickerProps) {
  if (items.length === 0) return null
  const loop = Array.from({ length: Math.ceil(MIN_ITEMS_PER_COPY / items.length) }, () => items).flat()

  // Rendered twice: the track scrolls by one copy, then jumps back unseen.
  const copy = (hidden: boolean) => (
    <ul className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {loop.map((item, index) => {
        const colour = item.teamId ? teams.get(item.teamId)?.colour : undefined
        return (
          <li key={index} className="flex items-center gap-2 px-[1.5vw] whitespace-nowrap">
            <span className="text-gold-300 uppercase tracking-[0.2em] text-[1.3vh]">{item.label}</span>
            <span className="text-white/90" style={colour ? { color: colour } : undefined}>
              {item.text}
            </span>
            <span className="ml-[1.5vw] text-white/25" aria-hidden="true">
              &#9679;
            </span>
          </li>
        )
      })}
    </ul>
  )

  return (
    <div className="relative z-10 flex h-[3.6vh] shrink-0 items-stretch overflow-hidden border-t border-gold-400/30 bg-night-950/90 font-display text-[1.8vh] tracking-wide">
      <span className="z-10 flex shrink-0 items-center gap-2 bg-red-600 px-[1vw] font-bold tracking-[0.2em] text-white uppercase">
        <span className="live-dot h-[1vh] w-[1vh] rounded-full bg-white" aria-hidden="true" />
        Live
      </span>
      <div className="min-w-0 flex-1 overflow-hidden">
        <div
          className="ticker-track flex h-full w-max"
          style={{ '--ticker-duration': `${loop.length * SECONDS_PER_ITEM}s` } as CSSProperties}
        >
          {copy(false)}
          {copy(true)}
        </div>
      </div>
    </div>
  )
}
