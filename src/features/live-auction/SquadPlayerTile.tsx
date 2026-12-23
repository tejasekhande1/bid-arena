import { Helmet } from '../../components/cricket/Helmet.tsx'
import { RoleIcon } from '../../components/cricket/RoleIcon.tsx'
import type { Player, Team } from '../../types/tournament.ts'

interface SquadPlayerTileProps {
  player: Player
  team: Team
  // Price paid at auction; omitted for the captain.
  price?: number
  captain?: boolean
  // Placed by draw after a round with no bids.
  allocated?: boolean
}

// A small trading card for the final squads, in the same style as the auction card.
export function SquadPlayerTile({
  player,
  team,
  price,
  captain = false,
  allocated = false,
}: SquadPlayerTileProps) {
  return (
    <div
      className="aspect-[3/4] rounded-xl p-[2px]"
      style={{
        background: captain
          ? 'linear-gradient(150deg, #ffdf8a, #9a7212 40%, #ffdf8a 62%, #6e5310)'
          : `linear-gradient(150deg, ${team.colour}, color-mix(in srgb, ${team.colour} 35%, #050b1a))`,
      }}
    >
      <div className="card-stripes relative flex h-full flex-col overflow-hidden rounded-[10px] bg-gradient-to-b from-night-700 via-night-800 to-night-950">
        <span className="absolute top-[5%] left-[6%] flex h-[15%] items-center justify-center rounded-full bg-gold-400 px-[6%] text-night-950">
          <RoleIcon role={player.role} className="h-[70%] w-auto" />
        </span>
        {captain && (
          <span className="absolute top-[5%] right-[6%] flex h-[15%] items-center rounded-full bg-gold-400 px-[8%] font-display text-[min(0.9vw,1.4vh)] font-bold text-night-950">
            C
          </span>
        )}

        <Helmet
          colour={team.colour}
          className="mx-auto mt-[16%] w-[74%] drop-shadow-[0_4px_6px_rgb(0_0_0/0.6)]"
        />

        <div className="mt-auto px-[6%] pb-[7%] text-center">
          <p className="line-clamp-2 font-display text-[min(1vw,1.6vh)] leading-tight font-bold tracking-wide uppercase">
            {player.name}
          </p>
          <p
            className={`mt-[4%] inline-block rounded-full px-[10%] text-[min(0.85vw,1.3vh)] font-semibold ${
              captain ? 'bg-gold-400 text-night-950' : 'bg-night-950/80 text-gold-300'
            }`}
          >
            {captain ? 'Captain' : allocated ? `${price} · draw` : `${price} pts`}
          </p>
        </div>
      </div>
    </div>
  )
}

// A dashed place for a squad spot that was never filled.
export function OpenSlotTile() {
  return (
    <div className="flex aspect-[3/4] items-center justify-center rounded-xl border-2 border-dashed border-amber-300/40 text-[min(0.9vw,1.4vh)] tracking-[0.2em] text-amber-200/70 uppercase">
      Open
    </div>
  )
}
