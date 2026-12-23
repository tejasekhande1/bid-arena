import { inkOn } from '../../components/cricket/colour.ts'
import { Jersey } from '../../components/cricket/Jersey.tsx'
import type { Team } from '../../types/tournament.ts'

interface LeaderPanelProps {
  team: Team | undefined
  amount: number
  bidCount: number
}

// The highest bid and who holds it, filled with the leading team's colour so the room
// can read it from the back. It pops each time the lead or the amount changes.
export function LeaderPanel({ team, amount, bidCount }: LeaderPanelProps) {
  if (!team) {
    return (
      <div className="rounded-2xl border-2 border-dashed border-white/15 bg-night-950/50 px-[1.2vw] py-[1.5vh]">
        <p className="text-[1.4vh] tracking-[0.3em] text-white/50 uppercase">Opening bid</p>
        <p className="font-display text-[min(7vw,10vh)] leading-none font-bold text-gold-300 tabular-nums">
          {amount}
        </p>
        <p className="mt-[1vh] text-[1.7vh] text-white/55">
          No bids yet. The first bid opens at the base price.
        </p>
      </div>
    )
  }

  return (
    <div
      key={`${team.id}-${amount}`}
      className="draw-reveal rounded-2xl border-[3px] px-[1.2vw] py-[1.2vh]"
      style={{
        borderColor: team.colour,
        background: `linear-gradient(135deg, color-mix(in srgb, ${team.colour} 60%, #050b1a), #050b1a 85%)`,
        boxShadow: `0 0 60px color-mix(in srgb, ${team.colour} 50%, transparent)`,
      }}
    >
      <div className="flex items-center gap-[1.2vw]">
        <Jersey
          colour={team.colour}
          mark=""
          className="h-[12vh] w-auto shrink-0 drop-shadow-[0_6px_12px_rgb(0_0_0/0.6)]"
        />
        <div className="min-w-0">
          <p className="text-[1.4vh] tracking-[0.3em] text-white/75 uppercase">Highest bid</p>
          <p className="font-display text-[min(7vw,10vh)] leading-none font-bold text-white tabular-nums">
            {amount}
          </p>
          <p className="text-[1.3vh] text-white/60">
            {bidCount} {bidCount === 1 ? 'bid' : 'bids'} so far
          </p>
        </div>
      </div>
      <p
        className="mt-[1vh] truncate rounded-lg px-3 py-[0.5vh] text-center font-display text-[min(2.4vw,3.4vh)] font-bold tracking-wider uppercase"
        style={{ backgroundColor: team.colour, color: inkOn(team.colour) }}
      >
        {team.name} leads
      </p>
    </div>
  )
}
