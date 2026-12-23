import { Helmet } from '../../components/cricket/Helmet.tsx'
import { RoleIcon } from '../../components/cricket/RoleIcon.tsx'
import type { Player, Team } from '../../types/tournament.ts'

interface CaptainCardProps {
  player: Player
  highlighted: boolean
  // The team this captain was drawn for, once revealed.
  team?: Team
}

// A cricket trading card: gold foil edge, helmet portrait, role badge and name plate.
export function CaptainCard({ player, highlighted, team }: CaptainCardProps) {
  return (
    <div
      className={`relative aspect-[3/4] w-[min(14vw,22vh)] rounded-2xl p-[2px] transition duration-150 ${
        highlighted ? '-translate-y-[1.5vh] scale-110 shadow-[0_0_45px_rgb(245_194_66/0.8)]' : ''
      } ${team ? 'opacity-70' : ''}`}
      style={{
        background: highlighted
          ? 'linear-gradient(150deg, #fff3c4, #f5c242 45%, #fff3c4 60%, #e0a91e)'
          : 'linear-gradient(150deg, #ffdf8a, #9a7212 40%, #ffdf8a 62%, #6e5310)',
      }}
    >
      <div className="card-stripes relative h-full overflow-hidden rounded-[14px] bg-gradient-to-b from-night-700 via-night-800 to-night-950">
        <span className="absolute top-[4%] left-[6%] flex h-[16%] items-center justify-center rounded-full bg-gold-400 px-[6%] text-night-950">
          <RoleIcon role={player.role} className="h-[70%] w-auto" />
        </span>
        <span className="absolute top-[5%] right-[6%] font-display text-[1.2vh] tracking-[0.15em] text-gold-300 uppercase">
          Iconic
        </span>

        <Helmet
          colour={team?.colour ?? '#3a5fb5'}
          className="absolute inset-x-0 top-[20%] mx-auto w-[80%] drop-shadow-[0_6px_10px_rgb(0_0_0/0.6)]"
        />

        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-night-950 via-night-950/95 to-transparent px-[6%] pt-[18%] pb-[6%] text-center">
          <p className="font-display text-[min(1.6vw,2.2vh)] leading-none font-bold tracking-wide uppercase">
            {player.name}
          </p>
          <p className="mt-[3%] text-[1.2vh] tracking-[0.2em] text-gold-300 uppercase">
            {player.role}
          </p>
        </div>

        {team && (
          <div
            className="draw-reveal absolute top-[42%] -right-[12%] -left-[12%] -rotate-12 py-[3%] text-center font-display text-[min(1.4vw,1.9vh)] font-bold tracking-widest text-night-950 uppercase shadow-lg"
            style={{ backgroundColor: team.colour }}
          >
            {team.name}
          </div>
        )}
      </div>
    </div>
  )
}
