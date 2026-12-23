interface LiveAuctionPageProps {
  onBack: () => void
}

// Placeholder: the live player auction (implementation-plan.md section 3.4) is the next step.
export function LiveAuctionPage({ onBack }: LiveAuctionPageProps) {
  return (
    <div className="stadium-bg relative flex min-h-screen flex-col items-center justify-center gap-6 px-6 text-center">
      <h1 className="font-display text-5xl font-bold uppercase">Player auction</h1>
      <p className="max-w-xl text-lg text-white/70">
        Captains are in place. The live bidding screen comes next.
      </p>
      <button
        type="button"
        onClick={onBack}
        className="rounded-full border border-white/20 px-6 py-2 text-white/80 transition hover:bg-white/10"
      >
        Back to the draw
      </button>
    </div>
  )
}
