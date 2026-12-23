interface TournamentSetupPageProps {
  onBack: () => void
}

// Placeholder: the setup screen (teams, budgets, auction rules) is the next step in the plan.
export function TournamentSetupPage({ onBack }: TournamentSetupPageProps) {
  return (
    <div className="stadium-bg relative flex min-h-screen flex-col items-center justify-center gap-6 px-6 text-center">
      <h1 className="font-display text-5xl font-bold uppercase">Tournament setup</h1>
      <p className="max-w-xl text-lg text-white/70">
        Team names, colours, budgets and auction rules will be configured here.
      </p>
      <button
        type="button"
        onClick={onBack}
        className="rounded-full border border-white/20 px-6 py-2 text-white/80 transition hover:bg-white/10"
      >
        Back to start
      </button>
    </div>
  )
}
