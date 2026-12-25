import { CountUp } from '../../components/common/CountUp.tsx'
import { inkOn } from '../../components/cricket/colour.ts'
import { Jersey } from '../../components/cricket/Jersey.tsx'
import type { Team } from '../../types/tournament.ts'

interface LeaderPanelProps {
  team: Team | undefined
  amount: number
  bidCount: number
  // The leading bid beats every price paid so far.
  newRecord: boolean
  // Set while two teams trade bids back and forth: the leader first.
  war: { teams: [Team, Team]; bids: number } | null
  // 0 while bidding is open, then 1 for "going once" and 2 for "going twice".
  going: number
}

// The highest bid and who holds it, filled with the leading team's colour so the room
// can read it from the back. The panel pops when the lead changes, the amount on every bid.
export function LeaderPanel({ team, amount, bidCount, newRecord, war, going }: LeaderPanelProps) {
  if (!team) {
    return (
      <div className="rounded-2xl border-2 border-dashed border-white/15 bg-night-950/50 px-[1.2vw] py-[1.5vh]">
        <p className="text-[1.4vh] tracking-[0.3em] text-white/50 uppercase">Opening bid</p>
        <p className="font-display text-[min(10vh,20cqw)] leading-none font-bold text-gold-300 tabular-nums">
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
      key={team.id}
      // The war ribbon hangs over the top edge; the extra top padding keeps it off the label.
      className={`draw-reveal relative rounded-2xl border-[3px] px-[1.2vw] pb-[1.2vh] ${war ? 'pt-[2.4vh]' : 'pt-[1.2vh]'}`}
      style={{
        borderColor: team.colour,
        background: `linear-gradient(135deg, color-mix(in srgb, ${team.colour} 60%, #050b1a), #050b1a 85%)`,
        boxShadow: `0 0 60px color-mix(in srgb, ${team.colour} 50%, transparent)`,
      }}
    >
      {/* A ribbon over the top edge, so it adds no height to a tight column */}
      {war && (
        <p
          className="war-pulse absolute -top-[1.4vh] right-[1vw] flex items-center gap-1.5 rounded-full bg-gradient-to-r from-orange-500 to-red-600 px-3 py-[0.3vh] font-display text-[min(1.7vh,4.5cqw)] font-bold tracking-wider whitespace-nowrap text-white uppercase"
          title={`${war.teams[0].name} and ${war.teams[1].name} trading bids`}
        >
          <span aria-hidden="true">&#128293;</span>
          Bidding war &middot; {war.bids} bids
        </p>
      )}
      <div className="flex items-center gap-[1.2vw]">
        <Jersey
          colour={team.colour}
          mark=""
          className="h-[min(12vh,32cqw)] w-auto shrink-0 drop-shadow-[0_6px_12px_rgb(0_0_0/0.6)]"
        />
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-[1.4vh] tracking-[0.3em] text-white/75 uppercase">
            Highest bid
            {newRecord && (
              <span className="badge-pop rounded-full bg-gold-400 px-2 py-0.5 text-[1.3vh] font-bold tracking-wider text-night-950">
                New record
              </span>
            )}
          </p>
          <p
            key={amount}
            className="bid-bump font-display text-[min(10vh,20cqw)] leading-none font-bold text-white tabular-nums"
          >
            <CountUp value={amount} />
          </p>
          <p className="text-[1.3vh] text-white/60">
            {bidCount} {bidCount === 1 ? 'bid' : 'bids'} so far
          </p>
        </div>
      </div>
      {going > 0 ? (
        <p
          key={going}
          className="going-call mt-[1vh] rounded-lg border-2 border-gold-400 bg-night-950/80 px-3 py-[0.5vh] text-center font-display text-[min(3.8vh,8cqw)] font-bold tracking-[0.15em] text-gold-300 uppercase"
        >
          {going === 1 ? 'Going once…' : 'Going twice…'}
        </p>
      ) : (
        <p
          className="mt-[1vh] truncate rounded-lg px-3 py-[0.5vh] text-center font-display text-[min(3.4vh,7.5cqw)] font-bold tracking-wider uppercase"
          style={{ backgroundColor: team.colour, color: inkOn(team.colour) }}
        >
          {team.name} leads
        </p>
      )}
    </div>
  )
}
