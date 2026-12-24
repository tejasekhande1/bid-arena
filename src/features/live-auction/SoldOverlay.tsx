import { useEffect, useMemo } from 'react'
import { Confetti } from '../../components/common/Confetti.tsx'
import { Jersey } from '../../components/cricket/Jersey.tsx'
import type { Player, Team } from '../../types/tournament.ts'

interface SoldOverlayProps {
  player: Player
  team: Team
  price: number
  // "Record buy", "3x base price" and the like, from saleBadges.
  badges: string[]
  onClose: () => void
}

const SHOW_FOR_MS = 3200

// Full-screen "SOLD" moment after the auctioneer confirms a sale.
export function SoldOverlay({ player, team, price, badges, onClose }: SoldOverlayProps) {
  useEffect(() => {
    const timer = window.setTimeout(onClose, SHOW_FOR_MS)
    return () => window.clearTimeout(timer)
  }, [onClose])

  const colours = useMemo(() => [team.colour, team.colour, '#ffdf8a', '#ffffff'], [team.colour])

  return (
    <div
      className="fixed inset-0 z-40 flex cursor-pointer items-center justify-center bg-night-950/85 backdrop-blur-sm"
      onClick={onClose}
      role="status"
      aria-live="assertive"
    >
      <Confetti colours={colours} />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(circle at 50% 55%, color-mix(in srgb, ${team.colour} 35%, transparent), transparent 60%)`,
        }}
      />
      <div className="draw-reveal relative flex items-center gap-[4vw]">
        <Jersey
          colour={team.colour}
          name={player.name.split(/\s+/).at(-1)}
          mark={String(price)}
          className="h-[42vh] w-auto drop-shadow-[0_20px_40px_rgb(0_0_0/0.7)]"
        />
        <div>
          <p className="stamp-in inline-block -rotate-6 rounded-xl border-[0.8vh] border-gold-400 px-[2vw] font-display text-[16vh] leading-[1.1] font-bold tracking-wider text-gold-400 uppercase">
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
          {badges.length > 0 && (
            <ul className="mt-[2.5vh] flex flex-wrap gap-[1vw]">
              {badges.map((badge, index) => (
                <li
                  key={badge}
                  className="badge-pop rounded-full bg-gold-400 px-[1.2vw] py-[0.6vh] font-display text-[2.6vh] font-bold tracking-wider text-night-950 uppercase shadow-[0_0_30px_rgb(245_194_66/0.5)]"
                  style={{ animationDelay: `${0.5 + index * 0.18}s` }}
                >
                  {badge}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
