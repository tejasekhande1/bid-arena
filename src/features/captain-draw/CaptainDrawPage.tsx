import { useEffect, useRef, useState } from 'react'
import { TournamentCrest } from '../../components/common/TournamentCrest.tsx'
import { Floodlight } from '../../components/stadium/Floodlight.tsx'
import { useAuctionStore, validCaptainPicks } from '../../stores/auctionStore.ts'
import { useSetupStore } from '../../stores/setupStore.ts'
import type { Player, Team } from '../../types/tournament.ts'
import { randomIndex } from '../../utils/random.ts'

interface CaptainDrawPageProps {
  onBack: () => void
  onContinue: () => void
}

interface Spin {
  teamId: string
  playerId: string
  highlightId: string
}

// The highlight hops this many times before it stops, slowing down as it goes.
const SPIN_HOPS = 20

function hopDelay(hop: number): number {
  return 60 + 380 * (hop / (SPIN_HOPS - 1)) ** 2.2
}

function initialsOf(name: string, max = 2): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, max)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('')
}

function splitYear(name: string): [string, string | null] {
  const match = name.match(/^(.*\S)\s+(\d{4})$/)
  return match ? [match[1], match[2]] : [name, null]
}

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function CaptainAvatar({ player, className }: { player: Player; className: string }) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-gold-300 to-gold-500 font-display font-bold text-night-950 ${className}`}
      aria-hidden="true"
    >
      {initialsOf(player.name)}
    </span>
  )
}

function TeamBadge({ team, className }: { team: Team; className: string }) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full font-display font-bold text-night-950 ${className}`}
      style={{ backgroundColor: team.colour }}
      aria-hidden="true"
    >
      {initialsOf(team.name, 3)}
    </span>
  )
}

// Each team in turn draws its captain from the pool of iconic players.
export function CaptainDrawPage({ onBack, onContinue }: CaptainDrawPageProps) {
  const settings = useSetupStore((state) => state.settings)
  const teams = useSetupStore((state) => state.teams)
  const players = useSetupStore((state) => state.players)
  const storedPicks = useAuctionStore((state) => state.captainPicks)
  const addCaptainPick = useAuctionStore((state) => state.addCaptainPick)
  const resetCaptainDraw = useAuctionStore((state) => state.resetCaptainDraw)

  const [chosenTeamId, setChosenTeamId] = useState<string | null>(null)
  const [spin, setSpin] = useState<Spin | null>(null)
  const [lastRevealed, setLastRevealed] = useState<{ teamId: string; playerId: string } | null>(
    null,
  )
  const [confirmReset, setConfirmReset] = useState(false)
  const timers = useRef<number[]>([])

  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), [])

  const captains = players.filter((player) => player.isIconic)
  const picks = validCaptainPicks(storedPicks, teams, players)
  // While the highlight is spinning, the saved pick stays hidden until it lands.
  const shownPicks = spin ? picks.filter((pick) => pick.teamId !== spin.teamId) : picks
  const captainOfTeam = new Map(shownPicks.map((pick) => [pick.teamId, pick.playerId]))
  const teamOfCaptain = new Map(shownPicks.map((pick) => [pick.playerId, pick.teamId]))
  const playerById = new Map(players.map((player) => [player.id, player]))
  const teamById = new Map(teams.map((team) => [team.id, team]))

  const pickedTeamIds = new Set(picks.map((pick) => pick.teamId))
  const pickedCaptainIds = new Set(picks.map((pick) => pick.playerId))
  const waitingTeams = teams.filter((team) => !pickedTeamIds.has(team.id))
  const openCaptains = captains.filter((captain) => !pickedCaptainIds.has(captain.id))

  const onTheDraw: Team | undefined = spin
    ? teamById.get(spin.teamId)
    : (waitingTeams.find((team) => team.id === chosenTeamId) ?? waitingTeams[0])
  const complete = !spin && waitingTeams.length === 0 && teams.length > 0

  function finishSpin(teamId: string, playerId: string) {
    setSpin(null)
    setLastRevealed({ teamId, playerId })
    setChosenTeamId(null)
  }

  function draw() {
    if (spin || !onTheDraw || openCaptains.length === 0) return
    const teamId = onTheDraw.id
    const captain = openCaptains[randomIndex(openCaptains.length)]
    // Saved before the reveal, so a refresh mid-spin cannot re-roll the pick (plan R3.5).
    addCaptainPick(teamId, captain.id)
    setLastRevealed(null)

    if (openCaptains.length === 1 || prefersReducedMotion()) {
      finishSpin(teamId, captain.id)
      return
    }

    // Hop through the captains still in the pool so the last hop lands on the drawn one.
    const target = openCaptains.findIndex((candidate) => candidate.id === captain.id)
    const count = openCaptains.length
    const sequence = Array.from(
      { length: SPIN_HOPS },
      (_, hop) => openCaptains[(((target - (SPIN_HOPS - 1 - hop)) % count) + count) % count].id,
    )
    setSpin({ teamId, playerId: captain.id, highlightId: sequence[0] })
    let elapsed = 0
    sequence.forEach((highlightId, hop) => {
      elapsed += hopDelay(hop)
      timers.current.push(
        window.setTimeout(
          () => setSpin((current) => (current ? { ...current, highlightId } : current)),
          elapsed,
        ),
      )
    })
    timers.current.push(window.setTimeout(() => finishSpin(teamId, captain.id), elapsed + 600))
  }

  // Space bar draws, so the auctioneer can run the draw without the mouse.
  const drawRef = useRef(draw)
  useEffect(() => {
    drawRef.current = draw
  })
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement
      if (event.code !== 'Space' || target.closest('button, input, select, textarea')) return
      event.preventDefault()
      drawRef.current()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const [title, year] = splitYear(settings.tournamentName)
  const lastTeam = lastRevealed ? teamById.get(lastRevealed.teamId) : undefined
  const lastCaptain = lastRevealed ? playerById.get(lastRevealed.playerId) : undefined

  return (
    <div className="night-sky relative flex min-h-screen flex-col overflow-hidden">
      <div className="floodlight-beam floodlight-beam-left opacity-60" />
      <div className="floodlight-beam floodlight-beam-right opacity-60" />
      <Floodlight className="floodlight absolute top-[3vh] left-[2vw] h-[26vh]" />
      <Floodlight className="floodlight absolute top-[3vh] right-[2vw] h-[26vh]" />

      <header className="relative z-10 flex items-center justify-center gap-4 px-6 pt-[3vh]">
        <TournamentCrest initials={initialsOf(title, 6)} year={year} className="h-[9vh] w-auto" />
        <div>
          <h1 className="font-display text-[min(5vw,5.5vh)] leading-none font-bold tracking-wide uppercase">
            Captains&rsquo; <span className="text-gold-300">lucky draw</span>
          </h1>
          <p className="mt-1 text-sm tracking-[0.25em] text-white/60 uppercase">
            {settings.tournamentName} &middot; {picks.length} of {teams.length} drawn
          </p>
        </div>
      </header>

      {/* The pool of captains the draw picks from */}
      <section className="relative z-10 mt-[3vh] px-6">
        <p className="text-center text-xs tracking-[0.3em] text-white/50 uppercase">
          Captains in the draw
        </p>
        <div className="mt-2 flex flex-wrap justify-center gap-3">
          {captains.map((captain) => {
            const drawnTeam = teamById.get(teamOfCaptain.get(captain.id) ?? '')
            const highlighted = spin?.highlightId === captain.id
            return (
              <div
                key={captain.id}
                className={`flex items-center gap-3 rounded-xl border bg-night-900/80 py-2 pr-5 pl-2 backdrop-blur transition duration-150 ${
                  highlighted
                    ? 'scale-110 border-gold-300 shadow-[0_0_40px_rgb(245_194_66/0.7)]'
                    : drawnTeam
                      ? 'border-white/10 opacity-50'
                      : 'border-white/15'
                }`}
              >
                <CaptainAvatar player={captain} className="h-[5vh] w-[5vh] text-[1.7vh]" />
                <div className="text-left">
                  <p className="text-[min(1.6vw,2.2vh)] leading-tight font-semibold">
                    {captain.name}
                  </p>
                  {drawnTeam ? (
                    <p className="flex items-center gap-1.5 text-xs text-white/70">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: drawnTeam.colour }}
                      />
                      {drawnTeam.name}
                    </p>
                  ) : (
                    <p className="text-xs text-white/50">{captain.role}</p>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* Spotlight: the team drawing next */}
      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 py-[2vh] text-center">
        {complete ? (
          <div className="draw-reveal">
            <p className="font-display text-[min(6vw,6vh)] leading-none font-bold uppercase">
              All captains drawn
            </p>
            <p className="mt-2 text-white/70">
              Every team has its captain. The player auction is next.
            </p>
            <button
              type="button"
              onClick={onContinue}
              className="mt-[3vh] rounded-full bg-gold-400 px-10 py-3 font-display text-2xl font-semibold tracking-wider text-night-950 uppercase shadow-[0_0_50px_rgb(245_194_66/0.45)] transition hover:bg-gold-300"
            >
              Start player auction
            </button>
          </div>
        ) : onTheDraw && openCaptains.length > 0 ? (
          <>
            <p className="text-sm tracking-[0.3em] text-gold-300 uppercase">On the draw</p>
            <div
              className="mt-3 flex items-center gap-5 rounded-2xl border bg-night-900/80 px-8 py-4 backdrop-blur"
              style={{
                borderColor: onTheDraw.colour,
                boxShadow: `0 0 60px color-mix(in srgb, ${onTheDraw.colour} 35%, transparent)`,
              }}
            >
              <TeamBadge team={onTheDraw} className="h-[9vh] w-[9vh] text-[2.6vh]" />
              <div className="text-left">
                <p className="font-display text-[min(5vw,5vh)] leading-none font-bold uppercase">
                  {onTheDraw.name}
                </p>
                <p className="mt-1 text-white/60">
                  Draws its captain from {openCaptains.length}{' '}
                  {openCaptains.length === 1 ? 'player' : 'players'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={draw}
              disabled={spin !== null}
              className="mt-[3vh] rounded-full bg-gold-400 px-10 py-3 font-display text-2xl font-semibold tracking-wider text-night-950 uppercase shadow-[0_0_50px_rgb(245_194_66/0.45)] transition hover:bg-gold-300 disabled:cursor-wait disabled:opacity-60"
            >
              {spin ? 'Drawing…' : 'Draw captain'}
            </button>
            <p className="mt-2 h-5 text-sm text-white/60">
              {lastCaptain && lastTeam ? (
                <>
                  Captain for{' '}
                  <span style={{ color: lastTeam.colour }} className="font-semibold">
                    {lastTeam.name}
                  </span>
                  : <span className="text-white">{lastCaptain.name}</span>
                </>
              ) : (
                !spin && 'Press Space or the button to draw'
              )}
            </p>
          </>
        ) : (
          <p className="text-white/70">No iconic players are flagged in setup.</p>
        )}
      </main>

      {/* Team slots: tap a waiting team to put it on the draw next */}
      <section
        className="relative z-10 mx-auto grid w-full max-w-6xl gap-4 px-6 pb-[4vh]"
        style={{ gridTemplateColumns: `repeat(${Math.min(teams.length, 4)}, minmax(0, 1fr))` }}
      >
        {teams.map((team) => {
          const captain = playerById.get(captainOfTeam.get(team.id) ?? '')
          const waiting = !pickedTeamIds.has(team.id)
          const isOnTheDraw = onTheDraw?.id === team.id && !complete
          const justRevealed = lastRevealed?.teamId === team.id
          return (
            <button
              key={team.id}
              type="button"
              disabled={!waiting || spin !== null}
              onClick={() => setChosenTeamId(team.id)}
              aria-pressed={isOnTheDraw}
              className={`flex flex-col justify-start overflow-hidden rounded-xl border bg-night-900/85 text-left backdrop-blur transition ${
                waiting && !spin ? 'hover:border-white/40' : ''
              } ${justRevealed ? 'draw-reveal' : ''}`}
              style={{
                borderColor: isOnTheDraw || captain ? team.colour : 'rgb(255 255 255 / 0.1)',
              }}
            >
              <div className="h-1.5 w-full shrink-0" style={{ backgroundColor: team.colour }} />
              <div className="w-full px-5 py-[2.4vh]">
                <p className="flex items-center justify-between gap-2">
                  <span className="font-display text-[min(2.8vw,3.6vh)] leading-tight font-semibold uppercase">
                    {team.name}
                  </span>
                  {isOnTheDraw && (
                    <span className="rounded-full bg-gold-400/15 px-2 py-0.5 text-[10px] tracking-wider text-gold-300 uppercase">
                      On the draw
                    </span>
                  )}
                </p>
                {captain ? (
                  <div className="mt-3 flex items-center gap-3">
                    <CaptainAvatar player={captain} className="h-[5.5vh] w-[5.5vh] text-[1.8vh]" />
                    <div className="min-w-0">
                      <p className="text-xs tracking-wider text-white/50 uppercase">Captain</p>
                      <p className="text-[min(1.8vw,2.4vh)] leading-tight font-semibold">
                        {captain.name}
                      </p>
                      <p className="text-xs text-white/50">{captain.role}</p>
                    </div>
                  </div>
                ) : (
                  <p className="mt-3 flex h-[5.5vh] items-center rounded-lg border border-dashed border-white/15 px-3 text-sm text-white/40">
                    Captain to be drawn
                  </p>
                )}
              </div>
            </button>
          )
        })}
      </section>

      <footer className="absolute bottom-[1.5vh] left-[2vw] z-10 flex items-center gap-4 text-xs text-white/40">
        <button type="button" onClick={onBack} className="hover:text-white">
          Back to start
        </button>
        {picks.length > 0 &&
          !spin &&
          (confirmReset ? (
            <span className="flex items-center gap-3">
              Clear all {picks.length} picks?
              <button
                type="button"
                onClick={() => {
                  resetCaptainDraw()
                  setLastRevealed(null)
                  setConfirmReset(false)
                }}
                className="font-semibold text-red-300 hover:text-red-200"
              >
                Reset draw
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="hover:text-white"
              >
                Keep
              </button>
            </span>
          ) : (
            <button type="button" onClick={() => setConfirmReset(true)} className="hover:text-white">
              Reset draw
            </button>
          ))}
      </footer>
    </div>
  )
}
