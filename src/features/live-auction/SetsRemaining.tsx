import type { PlayerSet } from '../../types/tournament.ts'

interface SetsRemainingProps {
  sets: PlayerSet[]
  // Players still to come this round per set id, not counting the one on the block.
  remaining: Map<string, number>
  currentSetId: string | null
  total: number
}

// How many players are left in each set, without names: the order is drawn at random, so
// showing who comes next would let teams save their purse for a known player.
export function SetsRemaining({ sets, remaining, currentSetId, total }: SetsRemainingProps) {
  return (
    <div className="flex h-full min-w-0 flex-col rounded-2xl border border-white/10 bg-night-900/50 px-4 py-[1vh]">
      <p className="text-[1.3vh] tracking-[0.25em] text-white/45 uppercase">
        Still to come this round · {total} {total === 1 ? 'player' : 'players'}, order hidden
      </p>
      <ol className="mt-[1vh] flex min-h-0 flex-1 items-stretch gap-[0.6vw]">
        {sets.map((item) => {
          const count = remaining.get(item.id) ?? 0
          const current = item.id === currentSetId
          return (
            <li
              key={item.id}
              className={`flex min-w-0 flex-1 flex-col items-center justify-center rounded-xl border px-1 text-center ${
                current
                  ? 'border-gold-400/70 bg-gold-400/10'
                  : count > 0
                    ? 'border-white/10 bg-night-950/50'
                    : 'border-white/5 opacity-40'
              }`}
            >
              <span className="font-display text-[min(2.4vw,3.6vh)] leading-none font-bold tabular-nums">
                {count}
              </span>
              <span className="mt-[0.4vh] w-full truncate text-[1.3vh] tracking-wider text-white/60 uppercase">
                {item.name}
              </span>
              {current && (
                <span className="text-[1.1vh] tracking-[0.2em] text-gold-300 uppercase">Now</span>
              )}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
