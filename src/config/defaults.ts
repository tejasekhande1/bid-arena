import type { TournamentSettings } from '../types/tournament.ts'

// Starting values from implementation-plan.md section 2. Editable in Settings later.
export const DEFAULT_SETTINGS: TournamentSettings = {
  tournamentName: 'Noovosoft Premier League 2027',
  teamCount: 4,
  playerCount: 28,
  squadSize: 7,
  budgetPerTeam: 1000,
  basePrice: 50,
  bidIncrement: 10,
}
