import { useState } from 'react'
import { CricketBall } from '../../components/common/CricketBall.tsx'
import { FullscreenButton } from '../../components/common/FullscreenButton.tsx'
import { TournamentCrest } from '../../components/common/TournamentCrest.tsx'
import { Floodlight } from '../../components/stadium/Floodlight.tsx'
import { StadiumGround } from '../../components/stadium/StadiumGround.tsx'
import type { TournamentSettings } from '../../types/tournament.ts'
import type { SetupIssue } from '../../utils/setupReadiness.ts'
import { sounds } from '../../utils/sound.ts'

interface LandingPageProps {
  settings: TournamentSettings
  playerCount: number
  setupIssues: SetupIssue[]
  onStart: () => void
  onOpenSetup: () => void
}

const TAGLINE = ["Captains' draw", 'Player auction', 'Final squads']

// "Noovosoft Premier League 2027" -> "Noovosoft Premier League" + "2027".
function splitYear(name: string): [string, string | null] {
  const match = name.match(/^(.*\S)\s+(\d{4})$/)
  return match ? [match[1], match[2]] : [name, null]
}

function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('')
}

function GavelIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <g transform="rotate(-45 12 12)">
        <rect x="6" y="1.5" width="12" height="6.5" rx="1.5" />
        <rect x="11" y="8" width="2" height="13" rx="1" />
      </g>
      <rect x="1.5" y="19.5" width="11" height="3" rx="1" />
    </svg>
  )
}

export function LandingPage({
  settings,
  playerCount,
  setupIssues,
  onStart,
  onOpenSetup,
}: LandingPageProps) {
  const [showBlocked, setShowBlocked] = useState(false)
  const [title, year] = splitYear(settings.tournamentName)
  const formatPoints = (points: number) => points.toLocaleString('en-US')

  const format = [
    { label: 'Teams', value: settings.teamCount },
    { label: 'Players', value: playerCount },
    {
      label: 'Squad',
      value: `${settings.minSquadSize} to ${settings.maxSquadSize}`,
      note: 'incl. captain',
    },
    { label: 'Purse', value: formatPoints(settings.budgetPerTeam), note: 'points' },
    { label: 'Bid step', value: settings.bidIncrement, note: 'points' },
  ]

  return (
    <div className="night-sky relative flex min-h-screen flex-col overflow-hidden">
      {/* Ground seen from the broadcast camera, fading into the night sky */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[60vh] [perspective:900px]">
        <StadiumGround className="motion-safe:animate-ground absolute left-1/2 aspect-square w-[max(120vw,150vh)] [top:calc(64%-max(60vw,75vh))] [transform:translateX(-50%)_rotateX(64deg)]" />
      </div>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[55vh] bg-gradient-to-b from-night-950 via-night-950/80 to-transparent" />

      <div className="floodlight-beam floodlight-beam-left" />
      <div className="floodlight-beam floodlight-beam-right" />
      <Floodlight className="floodlight absolute top-[3vh] left-[2vw] h-[34vh]" />
      <Floodlight className="floodlight absolute top-[3vh] right-[2vw] h-[34vh]" />

      <main className="relative z-10 flex flex-1 flex-col items-center px-6 pt-[5vh] pb-[4vh] text-center">
        <TournamentCrest
          initials={initialsOf(title)}
          year={year}
          className="motion-safe:animate-rise h-[26vh] w-auto drop-shadow-[0_10px_30px_rgb(0_0_0/0.6)]"
        />

        <h1 className="motion-safe:animate-rise mt-[2vh] font-display text-[min(7vw,8vh)] leading-none font-bold tracking-wide uppercase [animation-delay:100ms]">
          {title}
          {year && (
            <span className="ml-[0.25em] bg-gradient-to-b from-gold-300 to-gold-500 bg-clip-text text-transparent">
              {year}
            </span>
          )}
        </h1>

        <div className="motion-safe:animate-rise mt-[2.5vh] flex w-full max-w-6xl items-center gap-[2vw] [animation-delay:200ms]">
          <span className="h-px flex-1 bg-gradient-to-r from-transparent to-gold-400/80" />
          <ol className="flex items-center gap-[1.5vw] -mr-[0.25em] font-display text-[min(3vw,2.6vh)] font-medium tracking-[0.25em] whitespace-nowrap text-gold-300 uppercase">
            {TAGLINE.map((step, index) => (
              <li key={step} className="flex items-center gap-[1.5vw]">
                {index > 0 && <CricketBall className="h-[0.7em] w-[0.7em]" />}
                {step}
              </li>
            ))}
          </ol>
          <span className="h-px flex-1 bg-gradient-to-l from-transparent to-gold-400/80" />
        </div>

        <button
          type="button"
          onClick={() => {
            if (setupIssues.length > 0) {
              setShowBlocked(true)
              return
            }
            sounds.start()
            onStart()
          }}
          className="motion-safe:animate-rise group mt-[4vh] inline-flex items-center gap-3 rounded-full bg-gold-400 px-10 py-4 font-display text-2xl font-semibold tracking-wider text-night-950 uppercase shadow-[0_0_50px_rgb(245_194_66/0.45)] transition [animation-delay:300ms] hover:bg-gold-300 hover:shadow-[0_0_70px_rgb(245_194_66/0.6)] focus-visible:ring-4 focus-visible:ring-gold-300/50 focus-visible:outline-none active:scale-[0.98]"
        >
          <GavelIcon className="h-7 w-7 transition-transform group-hover:-rotate-12" />
          Start Auction
        </button>

        {/* Auction format as a broadcast scorecard strip */}
        <dl className="motion-safe:animate-rise mt-auto flex w-full max-w-5xl flex-wrap overflow-hidden rounded-xl border border-white/15 bg-night-950/85 shadow-[0_20px_60px_rgb(0_0_0/0.6)] backdrop-blur [animation-delay:400ms]">
          <div className="flex items-center bg-gold-400 px-5 py-3 font-display text-lg font-bold tracking-wider text-night-950 uppercase">
            Auction format
          </div>
          {format.map((item) => (
            <div
              key={item.label}
              className="flex flex-1 flex-col items-center justify-center border-l border-white/10 px-4 py-2"
            >
              <dt className="text-xs font-semibold tracking-[0.2em] text-gold-300 uppercase">
                {item.label}
              </dt>
              <dd className="font-display text-3xl leading-tight font-bold whitespace-nowrap text-white">
                {item.value}
                {item.note && (
                  <span className="ml-1 font-sans text-xs font-normal text-white/50">{item.note}</span>
                )}
              </dd>
            </div>
          ))}
        </dl>
      </main>

      {showBlocked && (
        <div
          className="absolute inset-0 z-30 flex items-center justify-center bg-night-950/80 p-6 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="setup-blocked-title"
        >
          <div className="w-full max-w-lg rounded-2xl border border-white/15 bg-night-900 p-6 shadow-2xl">
            <h2 id="setup-blocked-title" className="font-display text-2xl font-bold uppercase">
              Setup isn&rsquo;t finished
            </h2>
            <p className="mt-1 text-sm text-white/60">
              The captains&rsquo; draw needs these sorted first:
            </p>
            <ul className="mt-4 space-y-2 text-white/85">
              {setupIssues.map((issue) => (
                <li key={issue.message} className="flex items-baseline gap-2">
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-300" />
                  {issue.message}
                </li>
              ))}
            </ul>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={onOpenSetup}
                className="flex-1 rounded-lg bg-gold-400 px-4 py-2 font-semibold text-night-950 hover:bg-gold-300"
              >
                Open setup
              </button>
              <button
                type="button"
                onClick={() => setShowBlocked(false)}
                className="rounded-lg border border-white/15 px-4 py-2 text-white/80 hover:bg-white/10"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Setup happens before auction day, so it stays out of the way on the projector. */}
      <div className="absolute right-[2vw] bottom-[3vh] z-10 flex gap-2">
        <FullscreenButton className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-night-950/70 px-4 py-2 text-sm text-white/70 backdrop-blur transition hover:bg-night-950/90 hover:text-white focus-visible:ring-2 focus-visible:ring-gold-300/60 focus-visible:outline-none" />
        <button
          type="button"
          onClick={onOpenSetup}
          className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-night-950/70 px-4 py-2 text-sm text-white/70 backdrop-blur transition hover:bg-night-950/90 hover:text-white focus-visible:ring-2 focus-visible:ring-gold-300/60 focus-visible:outline-none"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="12" cy="12" r="3" />
            <path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1" strokeLinecap="round" />
          </svg>
          Setup
        </button>
      </div>
    </div>
  )
}
