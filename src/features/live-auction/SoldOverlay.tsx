import { useEffect } from 'react'
import { Jersey } from '../../components/cricket/Jersey.tsx'
import type { Player, Team } from '../../types/tournament.ts'

interface SoldOverlayProps {
  player: Player
  team: Team
  price: number
  onClose: () => void
}

const SHOW_FOR_MS = 2600

// Full-screen "SOLD" moment after the auctioneer confirms a sale.
export function SoldOverlay({ player, team, price, onClose }: SoldOverlayProps) {
  useEffect(() => {
    const timer = window.setTimeout(onClose, SHOW_FOR_MS)
    return () => window.clearTimeout(timer)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-40 flex cursor-pointer items-center justify-center bg-night-950/85 backdrop-blur-sm"
      onClick={onClose}
      role="status"
      aria-live="assertive"
    >
      <div className="draw-reveal flex items-center gap-[4vw]">
        <Jersey
          colour={team.colour}
          name={player.name.split(/\s+/).at(-1)}
          mark={String(price)}
          className="h-[42vh] w-auto drop-shadow-[0_20px_40px_rgb(0_0_0/0.7)]"
        />
        <div>
          <p className="inline-block -rotate-6 rounded-xl border-[0.8vh] border-gold-400 px-[2vw] font-display text-[16vh] leading-[1.1] font-bold tracking-wider text-gold-400 uppercase">
            Sold
          </p>
          <p className="mt-[3vh] font-display text-[6vh] leading-none font-bold uppercase">
            {player.name}
          </p>
          <p className="mt-[1.5vh] text-[3vh] text-white/80">
            to{' '}
            <span className="font-semibold" style={{ color: team.colour }}>
              {team.name}
            </span>{' '}
            for <span className="font-display font-bold text-gold-300">{price}</span> points
          </p>
        </div>
      </div>
    </div>
  )
}
