import { Navigate, Route, Routes, useNavigate, useParams } from 'react-router'
import { ROUTES } from './config/routes.ts'
import { CaptainDrawPage } from './features/captain-draw/CaptainDrawPage.tsx'
import { LandingPage } from './features/landing/LandingPage.tsx'
import { LiveAuctionPage } from './features/live-auction/LiveAuctionPage.tsx'
import { TournamentSetupPage } from './features/tournament/TournamentSetupPage.tsx'
import { useAuctionStore, validCaptainPicks } from './stores/auctionStore.ts'
import { useSetupStore } from './stores/setupStore.ts'
import { useFullscreenShortcut } from './utils/fullscreen.ts'
import { useMuteShortcut } from './utils/sound.ts'
import { SETUP_AREAS, getSetupIssues, minimumPlayers } from './utils/setupReadiness.ts'

function useSetupIssues() {
  const settings = useSetupStore((state) => state.settings)
  const teams = useSetupStore((state) => state.teams)
  const sets = useSetupStore((state) => state.sets)
  const players = useSetupStore((state) => state.players)
  return getSetupIssues({ settings, teams, sets, players })
}

function LandingRoute() {
  const navigate = useNavigate()
  const settings = useSetupStore((state) => state.settings)
  const playerTotal = useSetupStore((state) => state.players.length)
  const issues = useSetupIssues()

  return (
    <LandingPage
      settings={settings}
      playerCount={Math.max(playerTotal, minimumPlayers(settings))}
      setupIssues={issues}
      onStart={() => navigate(ROUTES.captainDraw)}
      onOpenSetup={() => navigate(ROUTES.setup())}
    />
  )
}

function SetupRoute() {
  const navigate = useNavigate()
  const { section } = useParams()
  const area = SETUP_AREAS.find((candidate) => candidate === section)
  if (!area) return <Navigate to={ROUTES.setup()} replace />

  return (
    <TournamentSetupPage
      section={area}
      onSectionChange={(next) => navigate(ROUTES.setup(next))}
      onBack={() => navigate(ROUTES.landing)}
    />
  )
}

// The draw opens the auction, so it needs finished setup even when reached by URL (plan R1.3).
function CaptainDrawRoute() {
  const navigate = useNavigate()
  const issues = useSetupIssues()
  if (issues.length > 0) return <Navigate to={ROUTES.setup(issues[0].area)} replace />

  return (
    <CaptainDrawPage
      onBack={() => navigate(ROUTES.landing)}
      onContinue={() => navigate(ROUTES.liveAuction)}
    />
  )
}

// Bidding starts only once every team has its captain.
function LiveAuctionRoute() {
  const navigate = useNavigate()
  const issues = useSetupIssues()
  const teams = useSetupStore((state) => state.teams)
  const players = useSetupStore((state) => state.players)
  const picks = useAuctionStore((state) => state.captainPicks)
  if (issues.length > 0) return <Navigate to={ROUTES.setup(issues[0].area)} replace />
  if (validCaptainPicks(picks, teams, players).length < teams.length) {
    return <Navigate to={ROUTES.captainDraw} replace />
  }

  return <LiveAuctionPage onBack={() => navigate(ROUTES.captainDraw)} />
}

function App() {
  useFullscreenShortcut()
  useMuteShortcut()

  return (
    <Routes>
      <Route path={ROUTES.landing} element={<LandingRoute />} />
      <Route path="/setup" element={<Navigate to={ROUTES.setup()} replace />} />
      <Route path="/setup/:section" element={<SetupRoute />} />
      <Route path={ROUTES.captainDraw} element={<CaptainDrawRoute />} />
      <Route path={ROUTES.liveAuction} element={<LiveAuctionRoute />} />
      <Route path="*" element={<Navigate to={ROUTES.landing} replace />} />
    </Routes>
  )
}

export default App
