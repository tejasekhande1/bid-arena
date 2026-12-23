import { CricketBall } from '../../components/common/CricketBall.tsx'
import type { TournamentSettings } from '../../types/tournament.ts'

interface LandingPageProps {
  settings: TournamentSettings
  onStart: () => void
}

const STEPS = ['Tournament setup', 'Captain draw', 'Live auction', 'Final squads']

// Shows a trailing year in gold: "Noovosoft Premier League 2027" -> "Noovosoft Premier League" + "2027".
function splitYear(name: string): [string, string | null] {
  const match = name.match(/^(.*\S)\s+(\d{4})$/)
  return match ? [match[1], match[2]] : [name, null]
}

export function LandingPage({ settings, onStart }: LandingPageProps) {
  const [title, year] = splitYear(settings.tournamentName)
  const auctionPool = settings.playerCount - settings.teamCount

  const stats = [
    { value: settings.teamCount, label: 'Teams' },
    { value: settings.playerCount, label: 'Players' },
    { value: settings.squadSize, label: 'Per squad', note: 'captain included' },
    {
      value: settings.budgetPerTeam.toLocaleString('en-US'),
      label: 'Points',
      note: 'budget per team',
    },
  ]

  return (
    <div className="stadium-bg relative flex min-h-screen flex-col overflow-hidden">
      <header className="relative z-10 flex items-center justify-between px-6 py-5 md:px-12">
        <div className="flex items-center gap-3">
          <CricketBall className="h-8 w-8" />
          <span className="font-display text-lg tracking-widest text-white/80 uppercase">
            Player Auction
          </span>
        </div>
        <span className="rounded-full border border-white/15 px-3 py-1 text-sm text-white/60">
          {auctionPool} players up for bidding
        </span>
      </header>

      <main className="relative z-10 flex w-full flex-1 flex-col items-center justify-center px-6 py-[3vh] text-center">
        <p className="motion-safe:animate-rise mb-[3vh] inline-flex items-center gap-2 rounded-full border border-gold-400/40 bg-gold-400/10 px-4 py-1.5 text-sm font-semibold tracking-[0.2em] text-gold-300 uppercase">
          <span className="h-2 w-2 rounded-full bg-gold-400" />
          Auction day
        </p>

        <h1 className="motion-safe:animate-rise font-display leading-[0.95] font-bold uppercase [animation-delay:100ms]">
          <span className="block text-[min(11vw,10vh)] text-white">{title}</span>
          {year && (
            <span className="mt-[1vh] block bg-gradient-to-b from-gold-300 to-gold-500 bg-clip-text text-[min(16vw,14vh)] text-transparent">
              {year}
            </span>
          )}
        </h1>

        <p className="motion-safe:animate-rise mt-[3vh] max-w-2xl text-lg text-white/70 [animation-delay:200ms] sm:text-xl">
          {settings.teamCount} captains drawn by lot, {auctionPool} players under the hammer,{' '}
          {settings.budgetPerTeam.toLocaleString('en-US')} points per team to build a squad of{' '}
          {settings.squadSize}.
        </p>

        <button
          type="button"
          onClick={onStart}
          className="motion-safe:animate-rise group mt-[5vh] inline-flex items-center gap-3 rounded-full bg-gold-400 px-10 py-4 font-display text-2xl font-semibold tracking-wider text-night-950 uppercase shadow-[0_0_40px_rgb(245_194_66/0.35)] transition [animation-delay:300ms] hover:bg-gold-300 hover:shadow-[0_0_60px_rgb(245_194_66/0.5)] focus-visible:ring-4 focus-visible:ring-gold-300/50 focus-visible:outline-none active:scale-[0.98]"
        >
          Start Auction
          <svg
            viewBox="0 0 24 24"
            className="h-6 w-6 transition-transform group-hover:translate-x-1"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            aria-hidden="true"
          >
            <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        <dl className="motion-safe:animate-rise mt-[6vh] grid w-full max-w-6xl grid-cols-2 gap-4 [animation-delay:400ms] md:grid-cols-4">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-white/10 bg-night-800/60 px-4 py-[2vh] backdrop-blur"
            >
              <dt className="sr-only">{stat.label}</dt>
              <dd>
                <span className="block font-display text-4xl font-bold text-white sm:text-5xl">
                  {stat.value}
                </span>
                <span className="mt-1 block text-sm font-semibold tracking-widest text-gold-300 uppercase">
                  {stat.label}
                </span>
                {stat.note && <span className="block text-xs text-white/50">{stat.note}</span>}
              </dd>
            </div>
          ))}
        </dl>
      </main>

      <footer className="relative z-10 px-6 pb-[3vh] md:px-12">
        <ol className="mx-auto flex max-w-4xl flex-wrap items-center justify-center gap-x-3 gap-y-2 text-sm text-white/60">
          {STEPS.map((step, index) => (
            <li key={step} className="flex items-center gap-3">
              <span className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/10 text-xs font-bold text-white">
                  {index + 1}
                </span>
                {step}
              </span>
              {index < STEPS.length - 1 && <span className="h-px w-8 bg-white/20" />}
            </li>
          ))}
        </ol>
      </footer>
    </div>
  )
}
