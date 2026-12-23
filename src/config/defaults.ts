import type { TournamentSettings } from '../types/tournament.ts'

// Starting values from implementation-plan.md section 2. Editable in Settings later.
export const DEFAULT_SETTINGS: TournamentSettings = {
  tournamentName: 'Noovosoft Premier League 2027',
  teamCount: 4,
  playerCount: 28,
  squadSize: 7,
  budgetPerTeam: 1000,
  defaultBasePrice: 50, // used when a player has no base price of their own
  bidIncrement: 10,
}
