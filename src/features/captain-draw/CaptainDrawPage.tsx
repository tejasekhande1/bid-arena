interface CaptainDrawPageProps {
  onBack: () => void
}

// Placeholder: the captain lucky draw opens the auction (implementation-plan.md section 3.3).
export function CaptainDrawPage({ onBack }: CaptainDrawPageProps) {
  return (
    <div className="stadium-bg relative flex min-h-screen flex-col items-center justify-center gap-6 px-6 text-center">
      <h1 className="font-display text-5xl font-bold uppercase">Captains' lucky draw</h1>
      <p className="max-w-xl text-lg text-white/70">
        The four iconic players will be drawn to the four teams here.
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
