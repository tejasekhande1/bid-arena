import { useState } from 'react'
import { CricketBall } from '../../components/common/CricketBall.tsx'
import { useAuctionStore } from '../../stores/auctionStore.ts'
import { useSetupStore } from '../../stores/setupStore.ts'
import { getSetupIssues, type SetupArea } from '../../utils/setupReadiness.ts'
import { PlayersManager } from '../players/PlayersManager.tsx'
import { SetsEditor } from '../sets/SetsEditor.tsx'
import { TeamsEditor } from './TeamsEditor.tsx'
import { TournamentSettingsForm } from './TournamentSettingsForm.tsx'

interface TournamentSetupPageProps {
  section: SetupArea
  onSectionChange: (section: SetupArea) => void
  onBack: () => void
}

export function TournamentSetupPage({ section: tab, onSectionChange, onBack }: TournamentSetupPageProps) {
  const settings = useSetupStore((state) => state.settings)
  const teams = useSetupStore((state) => state.teams)
  const sets = useSetupStore((state) => state.sets)
  const players = useSetupStore((state) => state.players)
  // Sales, purses and the queue all refer to this setup, so it stays fixed while an auction runs.
  const locked = useAuctionStore((state) => state.progress.started)
  const resetAuction = useAuctionStore((state) => state.resetAuction)
  const [confirmReset, setConfirmReset] = useState(false)

  const issues = getSetupIssues({ settings, teams, sets, players })
  const ready = issues.length === 0

  const tabs: { id: SetupArea; label: string; count?: string }[] = [
    { id: 'tournament', label: 'Tournament' },
    { id: 'teams', label: 'Teams', count: String(teams.length) },
    { id: 'sets', label: 'Sets', count: String(sets.length) },
    { id: 'players', label: 'Players', count: String(players.length) },
  ]

  return (
    <div className="min-h-screen bg-night-950">
      <header className="sticky top-0 z-20 border-b border-white/10 bg-night-950/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-6 pt-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded text-sm text-white/50 transition hover:text-white focus-visible:ring-2 focus-visible:ring-gold-300/60 focus-visible:outline-none"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-3.5 w-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              aria-hidden="true"
            >
              <path d="M19 12H5M11 6l-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Back to start
          </button>
          <span className="h-6 w-px bg-white/10" aria-hidden="true" />

          <div className="flex flex-1 flex-wrap items-center gap-3">
            <CricketBall className="h-7 w-7" />
            <div>
              <h1 className="text-xl leading-tight font-semibold">Tournament setup</h1>
              <p className="text-sm text-white/50">
                {settings.tournamentName.trim() || 'Unnamed tournament'}
              </p>
            </div>
            <span
              className={`ml-auto inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium ${
                ready ? 'bg-pitch-400/15 text-pitch-400' : 'bg-amber-400/10 text-amber-300'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${ready ? 'bg-pitch-400' : 'bg-amber-300'}`}
              />
              {ready
                ? 'Ready for auction day'
                : `${issues.length} ${issues.length === 1 ? 'item' : 'items'} left`}
            </span>
          </div>
        </div>

        <nav className="mx-auto mt-3 flex max-w-6xl gap-6 px-6" aria-label="Setup sections">
          {tabs.map((item) => {
            const active = item.id === tab
            const hasIssues = issues.some((issue) => issue.area === item.id)
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSectionChange(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative flex items-center gap-2 pb-3 text-sm font-medium transition ${
                  active ? 'text-white' : 'text-white/50 hover:text-white/80'
                }`}
              >
                {item.label}
                {item.count && (
                  <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-xs text-white/60 tabular-nums">
                    {item.count}
                  </span>
                )}
                {hasIssues && <span className="h-1.5 w-1.5 rounded-full bg-amber-300" />}
                {active && (
                  <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-gold-400" />
                )}
              </button>
            )
          })}
        </nav>
      </header>

      <main className="mx-auto max-w-6xl space-y-5 px-6 py-6">
        {locked && (
          <section className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl border border-gold-400/30 bg-gold-400/5 px-5 py-3 text-sm">
            <p className="flex-1 text-white/80">
              <span className="font-medium text-gold-300">Setup is locked while the auction runs.</span>{' '}
              Changing teams, players or prices now would no longer match the sales already made.
              Reset the auction to edit; the captain draw stays.
            </p>
            {confirmReset ? (
              <span className="flex items-center gap-3">
                <span className="text-white/70">Clear all bids and sales?</span>
                <button
                  type="button"
                  onClick={() => {
                    resetAuction()
                    setConfirmReset(false)
                  }}
                  className="rounded-lg bg-red-500/90 px-3 py-1.5 font-semibold text-white hover:bg-red-500"
                >
                  Reset auction
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="text-white/60 hover:text-white"
                >
                  Keep
                </button>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="text-gold-300 underline-offset-2 hover:underline"
              >
                Reset auction
              </button>
            )}
          </section>
        )}

        {!ready && (
          <section className="flex flex-wrap items-baseline gap-x-5 gap-y-1 rounded-xl border border-amber-300/20 bg-amber-300/5 px-5 py-3 text-sm">
            <h2 className="font-medium text-amber-200">Before the auction can start:</h2>
            {issues.map((issue) => (
              <p key={issue.message} className="flex items-baseline gap-2 text-white/80">
                <span className="h-1.5 w-1.5 shrink-0 translate-y-[-1px] rounded-full bg-amber-300" />
                {issue.message}
                {issue.area !== tab && (
                  <button
                    type="button"
                    onClick={() => onSectionChange(issue.area)}
                    className="text-gold-300 underline-offset-2 hover:underline"
                  >
                    Go to {issue.area}
                  </button>
                )}
              </p>
            ))}
          </section>
        )}

        <fieldset disabled={locked} className={`min-w-0 ${locked ? 'opacity-60' : ''}`}>
          {tab === 'tournament' && <TournamentSettingsForm />}
          {tab === 'teams' && <TeamsEditor />}
          {tab === 'sets' && <SetsEditor />}
          {tab === 'players' && <PlayersManager />}
        </fieldset>
      </main>
    </div>
  )
}
