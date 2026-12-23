import type { CSSProperties } from 'react'
import { Jersey } from '../../components/cricket/Jersey.tsx'
import type { TournamentSettings } from '../../types/tournament.ts'
import type { TeamStanding } from '../../utils/auctionRules.ts'

interface TeamBidRowProps {
  standing: TeamStanding
  index: number
  settings: TournamentSettings
  cap: number
  amount: number | null
  problem: string | null
  leading: boolean
  canBid: boolean
  onBid: () => void
}

// One team: shirt, purse, squad and the button that places its next bid.
export function TeamBidRow({
  standing,
  index,
  settings,
  cap,
  amount,
  problem,
  leading,
  canBid,
  onBid,
}: TeamBidRowProps) {
  const { team, captain, squadSize, remaining, full, neededForMinimum } = standing
  const surname = captain?.name.split(/\s+/).at(-1)

  return (
    <div
      className={`flex min-h-0 flex-1 items-center gap-[1vw] rounded-2xl border-2 px-[1vw] py-[1vh] transition ${
        leading ? 'shadow-[0_0_35px_var(--team)]' : ''
      }`}
      style={
        {
          '--team': team.colour,
          borderColor: leading ? team.colour : 'rgb(255 255 255 / 0.08)',
          background: `radial-gradient(circle at 10% 50%, color-mix(in srgb, ${team.colour} ${
            leading ? 45 : 22
          }%, transparent), transparent 65%), linear-gradient(180deg, #0d1a3a, #050b1a)`,
        } as CSSProperties
      }
    >
      <Jersey
        colour={team.colour}
        name={surname}
        mark={String(squadSize)}
        className="h-[min(9vh,80%)] w-auto shrink-0 drop-shadow-[0_4px_8px_rgb(0_0_0/0.6)]"
      />

      <div className="min-w-0 flex-1">
        <p className="flex items-baseline gap-2">
          <span className="font-display text-[min(1.9vw,2.8vh)] leading-none font-bold tracking-wide uppercase">
            {team.name}
          </span>
          {leading && (
            <span className="rounded-full bg-gold-400 px-2 text-[1.2vh] font-bold tracking-wider text-night-950 uppercase">
              Leading
            </span>
          )}
        </p>
        <p className="mt-[0.6vh] flex items-center gap-1" aria-label={`Squad ${squadSize} of ${settings.maxSquadSize}`}>
          {Array.from({ length: settings.maxSquadSize }, (_, slot) => (
            <span
              key={slot}
              className="h-[1vh] w-[1.6vh] rounded-sm"
              style={{
                backgroundColor:
                  slot < squadSize
                    ? team.colour
                    : slot < settings.minSquadSize
                      ? 'rgb(255 255 255 / 0.25)'
                      : 'rgb(255 255 255 / 0.08)',
              }}
            />
          ))}
          <span className="ml-1 text-[1.3vh] text-white/55">
            {full ? 'Squad full' : neededForMinimum > 0 ? `needs ${neededForMinimum} more` : 'minimum reached'}
          </span>
        </p>
      </div>

      <div className="text-right">
        <p className="text-[1.2vh] tracking-[0.2em] text-white/45 uppercase">Purse</p>
        <p className="font-display text-[min(2.2vw,3.2vh)] leading-none font-bold tabular-nums">
          {remaining}
        </p>
        <p className="text-[1.2vh] text-white/45 tabular-nums">{full ? 'no more buys' : `max bid ${Math.max(cap, 0)}`}</p>
      </div>

      <button
        type="button"
        onClick={onBid}
        disabled={!canBid || problem !== null}
        title={problem ?? undefined}
        className="w-[9vw] min-w-24 shrink-0 rounded-xl px-2 py-[1.2vh] text-center font-display font-bold uppercase transition enabled:hover:brightness-110 disabled:cursor-not-allowed"
        style={{
          backgroundColor: problem === null && canBid ? team.colour : 'rgb(255 255 255 / 0.06)',
          color: problem === null && canBid ? '#050b1a' : 'rgb(255 255 255 / 0.4)',
        }}
      >
        {problem === null && canBid && amount !== null ? (
          <>
            <span className="block text-[1.2vh] tracking-[0.2em] opacity-70">Bid · {index + 1}</span>
            <span className="block text-[min(2vw,2.8vh)] leading-none">{amount}</span>
          </>
        ) : (
          <span className="block text-[1.5vh] leading-tight tracking-wide normal-case">
            {canBid ? problem : 'Waiting'}
          </span>
        )}
      </button>
    </div>
  )
}
