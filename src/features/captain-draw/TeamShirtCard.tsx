import { Jersey } from '../../components/cricket/Jersey.tsx'
import type { Player, Team } from '../../types/tournament.ts'

interface TeamShirtCardProps {
  team: Team
  captain?: Player
  onTheDraw: boolean
  justRevealed: boolean
  selectable: boolean
  onSelect: () => void
}

// A team's shirt from the back: the captain's name goes on it once drawn, with C for captain.
export function TeamShirtCard({
  team,
  captain,
  onTheDraw,
  justRevealed,
  selectable,
  onSelect,
}: TeamShirtCardProps) {
  return (
    <button
      type="button"
      disabled={!selectable}
      onClick={onSelect}
      aria-pressed={onTheDraw}
      className={`relative flex items-center gap-[1vw] overflow-hidden rounded-2xl border-2 px-[1vw] py-[1.4vh] text-left transition ${
        selectable ? 'hover:brightness-125' : ''
      } ${justRevealed ? 'draw-reveal' : ''}`}
      style={{
        borderColor: onTheDraw || captain ? team.colour : 'rgb(255 255 255 / 0.08)',
        background: `radial-gradient(circle at 20% 50%, color-mix(in srgb, ${team.colour} ${
          captain ? 45 : 22
        }%, transparent), transparent 70%), linear-gradient(180deg, #0d1a3a, #050b1a)`,
      }}
    >
      <Jersey
        colour={team.colour}
        name={captain?.name.split(/\s+/).at(-1)}
        mark={captain ? 'C' : '?'}
        className="h-[13vh] w-auto shrink-0 drop-shadow-[0_6px_12px_rgb(0_0_0/0.6)]"
      />
      <div className="min-w-0">
        <p className="font-display text-[min(2.2vw,3.2vh)] leading-none font-bold tracking-wide uppercase">
          {team.name}
        </p>
        {captain ? (
          <>
            <p className="mt-[1vh] text-[1.2vh] tracking-[0.25em] text-white/50 uppercase">
              Captain
            </p>
            <p className="font-display text-[min(1.6vw,2.3vh)] leading-tight font-semibold uppercase">
              {captain.name}
            </p>
          </>
        ) : (
          <p className="mt-[1vh] text-[1.5vh] text-white/45">
            {onTheDraw ? 'On the draw now' : 'Waiting for the draw'}
          </p>
        )}
      </div>
      {onTheDraw && (
        <span className="absolute top-[1vh] right-[0.8vw] h-2.5 w-2.5 animate-pulse rounded-full bg-gold-400" />
      )}
    </button>
  )
}
