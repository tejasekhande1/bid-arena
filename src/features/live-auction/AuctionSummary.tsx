import { Jersey } from '../../components/cricket/Jersey.tsx'
import type { Player, TournamentSettings } from '../../types/tournament.ts'
import type { TeamStanding } from '../../utils/auctionRules.ts'
import { OpenSlotTile, SquadPlayerTile } from './SquadPlayerTile.tsx'

interface AuctionSummaryProps {
  standings: TeamStanding[]
  players: Map<string, Player>
  unsold: Player[]
  settings: TournamentSettings
}

// Final squads at the end of the auction, one column of player cards per team.
// Full results and exports are a later step (plan 3.5).
export function AuctionSummary({ standings, players, unsold, settings }: AuctionSummaryProps) {
  return (
    <div className="flex h-full flex-col">
      <div
        className="grid min-h-0 flex-1 gap-[1.2vw]"
        style={{ gridTemplateColumns: `repeat(${Math.min(standings.length, 4)}, minmax(0, 1fr))` }}
      >
        {standings.map(({ team, captain, purchases, spent, remaining, squadSize, neededForMinimum }) => (
          <section
            key={team.id}
            className="flex min-h-0 flex-col overflow-hidden rounded-2xl border-2"
            style={{
              borderColor: team.colour,
              background: `linear-gradient(180deg, color-mix(in srgb, ${team.colour} 22%, #050b1a), #050b1a 40%)`,
            }}
          >
            <header
              className="flex items-center gap-[0.8vw] px-[0.9vw] py-[1vh]"
              style={{ backgroundColor: `color-mix(in srgb, ${team.colour} 35%, transparent)` }}
            >
              <Jersey
                colour={team.colour}
                mark={String(squadSize)}
                className="h-[7vh] w-auto shrink-0 drop-shadow-[0_4px_8px_rgb(0_0_0/0.5)]"
              />
              <div className="min-w-0">
                <p className="truncate font-display text-[min(1.9vw,2.8vh)] leading-none font-bold tracking-wide uppercase">
                  {team.name}
                </p>
                <p className="mt-[0.5vh] text-[1.35vh] text-white/70 tabular-nums">
                  {squadSize} players · spent {spent} · {remaining} left
                </p>
                <p
                  className={`text-[1.3vh] font-semibold ${
                    neededForMinimum > 0 ? 'text-amber-300' : 'text-pitch-400'
                  }`}
                >
                  {neededForMinimum > 0
                    ? `${neededForMinimum} short of the minimum ${settings.minSquadSize}`
                    : 'Squad complete'}
                </p>
              </div>
            </header>

            <div className="grid min-h-0 flex-1 auto-rows-min grid-cols-3 content-start gap-[0.5vw] overflow-y-auto p-[0.7vw]">
              {captain && <SquadPlayerTile player={captain} team={team} captain />}
              {purchases.map((sale) => {
                const player = players.get(sale.playerId)
                return player ? (
                  <SquadPlayerTile
                    key={sale.playerId}
                    player={player}
                    team={team}
                    price={sale.price}
                    allocated={sale.allocated}
                  />
                ) : null
              })}
              {Array.from({ length: neededForMinimum }, (_, slot) => (
                <OpenSlotTile key={`open-${slot}`} />
              ))}
            </div>
          </section>
        ))}
      </div>

      {unsold.length > 0 && (
        <p className="mt-[1.2vh] text-[1.6vh] text-white/60">
          <span className="mr-2 tracking-[0.2em] text-white/40 uppercase">Unsold</span>
          {unsold.map((player) => player.name).join(' · ')}
        </p>
      )}
    </div>
  )
}
