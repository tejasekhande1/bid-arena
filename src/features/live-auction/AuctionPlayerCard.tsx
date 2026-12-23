import { Helmet } from '../../components/cricket/Helmet.tsx'
import { RoleIcon } from '../../components/cricket/RoleIcon.tsx'
import type { Player } from '../../types/tournament.ts'

interface AuctionPlayerCardProps {
  player: Player
  setName: string
  basePrice: number
  // Shell colour of the helmet: the leading team's colour while bids come in.
  colour?: string
}

// The player on the block, as a large trading card.
export function AuctionPlayerCard({ player, setName, basePrice, colour }: AuctionPlayerCardProps) {
  const bowling = player.bowlingStyle === 'Does not bowl' ? null : player.bowlingStyle

  return (
    <div
      className="relative aspect-[3/4] h-full rounded-3xl p-[3px] shadow-[0_20px_60px_rgb(0_0_0/0.6)]"
      style={{ background: 'linear-gradient(150deg, #ffdf8a, #9a7212 40%, #ffdf8a 62%, #6e5310)' }}
    >
      <div className="card-stripes relative h-full overflow-hidden rounded-[21px] bg-gradient-to-b from-night-700 via-night-800 to-night-950">
        <div className="absolute inset-x-0 top-0 bg-gold-400 py-[1.2%] text-center font-display text-[1.6vh] font-bold tracking-[0.3em] text-night-950 uppercase">
          {setName}
        </div>
        <span className="absolute top-[9%] left-[6%] flex h-[11%] items-center justify-center rounded-full bg-gold-400 px-[5%] text-night-950">
          <RoleIcon role={player.role} className="h-[70%] w-auto" />
        </span>

        <Helmet
          colour={colour ?? '#3a5fb5'}
          className="absolute inset-x-0 top-[18%] mx-auto w-[78%] drop-shadow-[0_8px_14px_rgb(0_0_0/0.6)] transition-colors"
        />

        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-night-950 via-night-950/95 to-transparent px-[7%] pt-[16%] pb-[6%] text-center">
          <p className="font-display text-[min(2.4vw,3.6vh)] leading-none font-bold tracking-wide uppercase">
            {player.name}
          </p>
          <p className="mt-[2%] text-[1.5vh] tracking-[0.2em] text-gold-300 uppercase">
            {player.role}
          </p>
          <p className="mt-[1%] text-[1.4vh] text-white/55">
            {player.battingStyle} bat{bowling && ` · ${bowling}`}
          </p>
          <div className="mx-auto mt-[4%] inline-flex items-baseline gap-2 rounded-full border border-gold-400/40 bg-night-950/80 px-4 py-1">
            <span className="text-[1.3vh] tracking-[0.2em] text-white/50 uppercase">Base</span>
            <span className="font-display text-[2.4vh] font-bold text-gold-300">{basePrice}</span>
          </div>
        </div>
      </div>
    </div>
  )
}
