import { useEffect } from 'react'
import type { Player } from '../../types/tournament.ts'

interface UnsoldOverlayProps {
  player: Player
  onClose: () => void
}

const SHOW_FOR_MS = 1600

// A brief "UNSOLD" stamp when nobody bids; the player comes back next round.
export function UnsoldOverlay({ player, onClose }: UnsoldOverlayProps) {
  useEffect(() => {
    const timer = window.setTimeout(onClose, SHOW_FOR_MS)
    return () => window.clearTimeout(timer)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-40 flex cursor-pointer items-center justify-center bg-night-950/75 backdrop-blur-[2px]"
      onClick={onClose}
      role="status"
      aria-live="assertive"
    >
      <div className="text-center">
        <p className="stamp-in inline-block rotate-[-8deg] rounded-xl border-[0.8vh] border-white/60 px-[2vw] font-display text-[14vh] leading-[1.1] font-bold tracking-wider text-white/70 uppercase">
          Unsold
        </p>
        <p className="mt-[3vh] font-display text-[5vh] leading-none font-bold text-white/85 uppercase">
          {player.name}
        </p>
        <p className="mt-[1vh] text-[2.4vh] text-white/55">Back in the next round</p>
      </div>
    </div>
  )
}
