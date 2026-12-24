import { useEffect, useMemo, useRef, useState } from 'react'
import { Confetti } from '../../components/common/Confetti.tsx'
import { Jersey } from '../../components/cricket/Jersey.tsx'
import type { Team } from '../../types/tournament.ts'
import type { Award } from '../../utils/auctionStats.ts'
import { sounds } from '../../utils/sound.ts'

interface AwardsRevealProps {
  awards: Award[]
  teams: Map<string, Team>
  onDone: () => void
}

// The awards are dealt face down with only their titles showing; the auctioneer turns them
// over one at a time (Space, Enter, the right arrow or a click), then moves on to the squads.
export function AwardsReveal({ awards, teams, onDone }: AwardsRevealProps) {
  const [revealed, setRevealed] = useState(0)
  const allShown = revealed >= awards.length
  const latest = awards[revealed - 1]
  const latestTeam = latest?.teamId ? teams.get(latest.teamId) : undefined
  const colours = useMemo(
    () => (latestTeam ? [latestTeam.colour, '#ffdf8a', '#ffffff'] : ['#ffdf8a', '#ffffff']),
    [latestTeam],
  )

  function next() {
    if (allShown) return
    setRevealed(revealed + 1)
    if (revealed + 1 === awards.length) sounds.cheer()
    else sounds.record()
  }

  const nextRef = useRef(next)
  useEffect(() => {
    nextRef.current = next
  })
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement
      if (target.closest('button, input, select, textarea')) return
      if (event.code !== 'Space' && event.key !== 'Enter' && event.key !== 'ArrowRight') return
      event.preventDefault()
      nextRef.current()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <div className="flex h-full flex-col items-center">
      {revealed > 0 && <Confetti key={revealed} colours={colours} pieces={60} />}
      <div
        className="grid w-full flex-1 content-center gap-[1.5vw]"
        style={{ gridTemplateColumns: `repeat(${Math.min(awards.length, 3)}, minmax(0, 1fr))` }}
      >
        {awards.map((award, index) => {
          const team = award.teamId ? teams.get(award.teamId) : undefined
          const shown = index < revealed
          return shown ? (
            <section
              key={award.id}
              className="award-flip flex min-h-[24vh] items-center gap-[1.4vw] rounded-2xl border-2 px-[1.4vw] py-[2vh]"
              style={{
                borderColor: team?.colour ?? '#f5c242',
                background: `linear-gradient(135deg, color-mix(in srgb, ${team?.colour ?? '#f5c242'} 45%, #050b1a), #050b1a 80%)`,
              }}
            >
              <Jersey
                colour={team?.colour ?? '#f5c242'}
                mark={String(index + 1)}
                className="h-[15vh] w-auto shrink-0 drop-shadow-[0_6px_12px_rgb(0_0_0/0.6)]"
              />
              <div className="min-w-0">
                <p className="text-[1.8vh] tracking-[0.3em] text-gold-300 uppercase">{award.title}</p>
                <p className="mt-[0.8vh] font-display text-[min(3vw,4.8vh)] leading-none font-bold uppercase">
                  {award.winner}
                </p>
                <p className="mt-[1vh] text-[2vh] text-white/70">{award.detail}</p>
              </div>
            </section>
          ) : (
            <button
              key={award.id}
              type="button"
              onClick={index === revealed ? next : undefined}
              disabled={index !== revealed}
              className={`card-stripes relative flex min-h-[24vh] flex-col items-center justify-center rounded-2xl border-2 py-[2vh] transition ${
                index === revealed
                  ? 'border-gold-400 bg-night-800 shadow-[0_0_40px_rgb(245_194_66/0.35)] hover:bg-night-700'
                  : 'border-white/10 bg-night-900/60'
              }`}
            >
              <span className="font-display text-[9vh] leading-none font-bold text-gold-400/80">?</span>
              <span className="mt-[1vh] text-[2vh] tracking-[0.3em] text-white/70 uppercase">
                {award.title}
              </span>
            </button>
          )
        })}
      </div>

      <div className="mt-[2vh] flex items-center gap-4">
        {allShown ? (
          <button
            type="button"
            onClick={onDone}
            className="rounded-full bg-gold-400 px-10 py-3 font-display text-[2.6vh] font-semibold tracking-wider text-night-950 uppercase shadow-[0_0_40px_rgb(245_194_66/0.45)] transition hover:bg-gold-300"
          >
            See the final squads
          </button>
        ) : (
          <>
            <p className="text-[1.8vh] text-white/60">
              Press Space to reveal the next award ({revealed} of {awards.length})
            </p>
            <button type="button" onClick={onDone} className="text-[1.6vh] text-white/40 hover:text-white">
              Skip to the squads
            </button>
          </>
        )}
      </div>
    </div>
  )
}
