import { useState } from 'react'
import { DEFAULT_SETTINGS } from './config/defaults.ts'
import { LandingPage } from './features/landing/LandingPage.tsx'
import { TournamentSetupPage } from './features/tournament/TournamentSetupPage.tsx'

type Screen = 'landing' | 'setup'

function App() {
  const [screen, setScreen] = useState<Screen>('landing')

  if (screen === 'setup') {
    return <TournamentSetupPage onBack={() => setScreen('landing')} />
  }

  return <LandingPage settings={DEFAULT_SETTINGS} onStart={() => setScreen('setup')} />
}

export default App
