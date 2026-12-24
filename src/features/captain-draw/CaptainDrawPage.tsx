import { useEffect, useRef, useState } from 'react'
import { FullscreenButton } from '../../components/common/FullscreenButton.tsx'
import { TournamentCrest } from '../../components/common/TournamentCrest.tsx'
import { Jersey } from '../../components/cricket/Jersey.tsx'
import { Floodlight } from '../../components/stadium/Floodlight.tsx'
import { useAuctionStore, validCaptainPicks } from '../../stores/auctionStore.ts'
import { useSetupStore } from '../../stores/setupStore.ts'
import type { Team } from '../../types/tournament.ts'
import { randomIndex } from '../../utils/random.ts'
import { setMuted, sounds, useMuted } from '../../utils/sound.ts'
import { CaptainCard } from './CaptainCard.tsx'
import { TeamShirtCard } from './TeamShirtCard.tsx'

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

// Each team in turn draws its captain from the pool of iconic players.
export function CaptainDrawPage({ onBack, onContinue }: CaptainDrawPageProps) {
  const settings = useSetupStore((state) => state.settings)
  const teams = useSetupStore((state) => state.teams)
  const players = useSetupStore((state) => state.players)
  const storedPicks = useAuctionStore((state) => state.captainPicks)
  const addCaptainPick = useAuctionStore((state) => state.addCaptainPick)
  const resetCaptainDraw = useAuctionStore((state) => state.resetCaptainDraw)
  // Redrawing would swap captains under squads that are already bidding.
  const auctionStarted = useAuctionStore((state) => state.progress.started)

  const [chosenTeamId, setChosenTeamId] = useState<string | null>(null)
  const [spin, setSpin] = useState<Spin | null>(null)
  const [lastRevealed, setLastRevealed] = useState<{ teamId: string; playerId: string } | null>(
    null,
  )
  const [confirmReset, setConfirmReset] = useState(false)
  const muted = useMuted()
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
  // From the shown picks, so the captain being drawn stays in the pool until the spin lands.
  const pickedCaptainIds = new Set(shownPicks.map((pick) => pick.playerId))
  const waitingTeams = teams.filter((team) => !pickedTeamIds.has(team.id))
  const openCaptains = captains.filter((captain) => !pickedCaptainIds.has(captain.id))

  const onTheDraw: Team | undefined = spin
    ? teamById.get(spin.teamId)
    : (waitingTeams.find((team) => team.id === chosenTeamId) ?? waitingTeams[0])
  const complete = !spin && waitingTeams.length === 0 && teams.length > 0

  function finishSpin(teamId: string, playerId: string) {
    sounds.record()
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

    // The highlight jumps between captains at random (never twice in a row on the same one),
    // ending on the drawn captain. Built backwards from the result so the last hop always lands.
    // A left-to-right sweep would look like players being taken in list order.
    const target = openCaptains.findIndex((candidate) => candidate.id === captain.id)
    const hops = [target]
    while (hops.length < SPIN_HOPS) {
      const next = randomIndex(openCaptains.length - 1)
      hops.unshift(next >= hops[0] ? next + 1 : next)
    }
    const sequence = hops.map((index) => openCaptains[index].id)
    setSpin({ teamId, playerId: captain.id, highlightId: sequence[0] })
    let elapsed = 0
    sequence.forEach((highlightId, hop) => {
      elapsed += hopDelay(hop)
      timers.current.push(
        window.setTimeout(
          () => {
            sounds.tick()
            setSpin((current) => (current ? { ...current, highlightId } : current))
          },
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

      <header className="relative z-10 flex items-center justify-center gap-4 px-6 pt-[2.5vh]">
        <TournamentCrest initials={initialsOf(title, 6)} year={year} className="h-[8vh] w-auto" />
        <div>
          <h1 className="font-display text-[min(4.5vw,5vh)] leading-none font-bold tracking-wide uppercase">
            Captains&rsquo; <span className="text-gold-300">lucky draw</span>
          </h1>
          <p className="mt-1 text-[1.5vh] tracking-[0.25em] text-white/60 uppercase">
            {settings.tournamentName} &middot; {picks.length} of {teams.length} drawn
          </p>
        </div>
      </header>

      {/* The pool of captains the draw picks from */}
      <section className="relative z-10 mt-[2.5vh] flex flex-wrap justify-center gap-[1.5vw] px-6">
        {captains.map((captain) => (
          <CaptainCard
            key={captain.id}
            player={captain}
            highlighted={spin?.highlightId === captain.id}
            team={teamById.get(teamOfCaptain.get(captain.id) ?? '')}
          />
        ))}
      </section>

      {/* Spotlight: the team drawing next */}
      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 py-[1.5vh] text-center">
        {complete ? (
          <div className="draw-reveal">
            <p className="font-display text-[min(5vw,5.5vh)] leading-none font-bold uppercase">
              All captains drawn
            </p>
            <p className="mt-1 text-white/70">
              Every team has its captain. The player auction is next.
            </p>
            <button
              type="button"
              onClick={onContinue}
              className="mt-[2vh] rounded-full bg-gold-400 px-10 py-3 font-display text-2xl font-semibold tracking-wider text-night-950 uppercase shadow-[0_0_50px_rgb(245_194_66/0.45)] transition hover:bg-gold-300"
            >
              Start player auction
            </button>
          </div>
        ) : onTheDraw && openCaptains.length > 0 ? (
          <>
            <div
              className="flex items-center gap-[2vw] rounded-2xl border-2 py-[1vh] pr-[1.2vw] pl-[1vw]"
              style={{
                borderColor: onTheDraw.colour,
                background: `radial-gradient(circle at 12% 50%, color-mix(in srgb, ${onTheDraw.colour} 40%, transparent), transparent 60%), linear-gradient(180deg, #0d1a3a, #050b1a)`,
                boxShadow: `0 0 60px color-mix(in srgb, ${onTheDraw.colour} 30%, transparent)`,
              }}
            >
              <Jersey colour={onTheDraw.colour} mark="?" className="h-[11vh] w-auto shrink-0" />
              <div className="text-left">
                <p className="text-[1.4vh] tracking-[0.3em] text-gold-300 uppercase">On the draw</p>
                <p className="font-display text-[min(4.5vw,5vh)] leading-none font-bold uppercase">
                  {onTheDraw.name}
                </p>
                <p className="mt-1 text-[1.6vh] text-white/60">
                  Draws its captain from {openCaptains.length}{' '}
                  {openCaptains.length === 1 ? 'player' : 'players'}
                </p>
              </div>
              <button
                type="button"
                onClick={draw}
                disabled={spin !== null}
                className="ml-[1vw] rounded-full bg-gold-400 px-8 py-3 font-display text-[min(2vw,2.8vh)] font-semibold tracking-wider whitespace-nowrap text-night-950 uppercase shadow-[0_0_40px_rgb(245_194_66/0.45)] transition hover:bg-gold-300 disabled:cursor-wait disabled:opacity-60"
              >
                {spin ? 'Drawing…' : 'Draw captain'}
              </button>
            </div>
            <p className="mt-[1vh] h-5 text-sm text-white/60">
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

      {/* Team shirts: tap a waiting team to put it on the draw next */}
      <section
        className="relative z-10 mx-auto grid w-full max-w-7xl gap-[1.2vw] px-[3vw] pb-[4.5vh]"
        style={{ gridTemplateColumns: `repeat(${Math.min(teams.length, 4)}, minmax(0, 1fr))` }}
      >
        {teams.map((team) => (
          <TeamShirtCard
            key={team.id}
            team={team}
            captain={playerById.get(captainOfTeam.get(team.id) ?? '')}
            onTheDraw={onTheDraw?.id === team.id && !complete}
            justRevealed={lastRevealed?.teamId === team.id}
            selectable={!pickedTeamIds.has(team.id) && spin === null}
            onSelect={() => setChosenTeamId(team.id)}
          />
        ))}
      </section>

      <footer className="absolute bottom-[1.5vh] left-[2vw] z-10 flex items-center gap-4 text-xs text-white/40">
        <button type="button" onClick={onBack} className="hover:text-white">
          Back to start
        </button>
        <FullscreenButton className="inline-flex items-center gap-1.5 hover:text-white" />
        <button
          type="button"
          onClick={() => setMuted(!muted)}
          title={muted ? 'Turn sound on (M)' : 'Mute (M)'}
          aria-pressed={!muted}
          className="hover:text-white"
        >
          {muted ? 'Sound off' : 'Sound on'}
        </button>
        {auctionStarted && picks.length > 0 && (
          <span>The auction has started. Reset it before redrawing captains.</span>
        )}
        {picks.length > 0 &&
          !spin &&
          !auctionStarted &&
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
