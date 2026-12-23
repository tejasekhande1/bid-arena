import { Jersey } from '../../components/cricket/Jersey.tsx'
import type { Player, TournamentSettings } from '../../types/tournament.ts'
import type { TeamStanding } from '../../utils/auctionRules.ts'

interface AuctionSummaryProps {
  standings: TeamStanding[]
  players: Map<string, Player>
  unsold: Player[]
  settings: TournamentSettings
}

// Final squads at the end of the auction. Full results and exports are a later step (plan 3.5).
export function AuctionSummary({ standings, players, unsold, settings }: AuctionSummaryProps) {
  const belowMinimum = standings.filter((standing) => standing.neededForMinimum > 0)

  return (
    <div className="flex h-full flex-col">
      {belowMinimum.length > 0 && (
        <p className="mb-[1.5vh] rounded-xl border border-amber-300/30 bg-amber-300/10 px-4 py-2 text-[1.6vh] text-amber-200">
          Below the minimum squad of {settings.minSquadSize}:{' '}
          {belowMinimum
            .map((standing) => `${standing.team.name} (needs ${standing.neededForMinimum})`)
            .join(', ')}
          .
        </p>
      )}
      <div
        className="grid min-h-0 flex-1 gap-[1vw]"
        style={{ gridTemplateColumns: `repeat(${Math.min(standings.length, 4)}, minmax(0, 1fr))` }}
      >
        {standings.map(({ team, captain, purchases, spent, remaining }) => (
          <div
            key={team.id}
            className="flex min-h-0 flex-col overflow-hidden rounded-2xl border-2 bg-night-900/80"
            style={{ borderColor: team.colour }}
          >
            <div className="flex items-center gap-3 px-4 py-[1vh]" style={{ backgroundColor: `color-mix(in srgb, ${team.colour} 25%, transparent)` }}>
              <Jersey colour={team.colour} mark={String(1 + purchases.length)} className="h-[6vh] w-auto" />
              <div>
                <p className="font-display text-[2.6vh] leading-none font-bold uppercase">{team.name}</p>
                <p className="text-[1.3vh] text-white/60">
                  Spent {spent} · {remaining} left
                </p>
              </div>
            </div>
            <ol className="min-h-0 flex-1 space-y-[0.4vh] overflow-y-auto px-4 py-[1vh] text-[1.6vh]">
              {captain && (
                <li className="flex justify-between gap-2">
                  <span className="truncate font-semibold">{captain.name}</span>
                  <span className="text-gold-300">C</span>
                </li>
              )}
              {purchases.map((sale) => (
                <li key={sale.playerId} className="flex justify-between gap-2">
                  <span className="truncate">{players.get(sale.playerId)?.name}</span>
                  <span className="text-white/60 tabular-nums">{sale.price}</span>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
      {unsold.length > 0 && (
        <p className="mt-[1.5vh] text-[1.5vh] text-white/55">
          Unsold: {unsold.map((player) => player.name).join(', ')}
        </p>
      )}
    </div>
  )
}
