import type {
  BattingStyle,
  BowlingStyle,
  PlayerRole,
  TournamentSettings,
} from '../types/tournament.ts'

// Starting values from implementation-plan.md section 2. Editable in Setup.
export const DEFAULT_SETTINGS: TournamentSettings = {
  tournamentName: 'Noovosoft Premier League 2027',
  teamCount: 4,
  minSquadSize: 6,
  maxSquadSize: 8,
  budgetPerTeam: 1000,
  defaultBasePrice: 50, // used when a player has no base price of their own
  bidIncrement: 10,
}

export const TEAM_COUNT_RANGE = { min: 2, max: 8 }
export const SQUAD_SIZE_RANGE = { min: 2, max: 16 }

export const TEAM_COLOURS = [
  '#e2554f',
  '#4f8fe2',
  '#3fbf72',
  '#f5a623',
  '#b06ad9',
  '#2ec4c6',
  '#ec6fa8',
  '#9aa5b1',
]

// Default team names, one per colour above. Organisers rename them in Setup.
export const TEAM_NAMES = [
  'Crimson Kings',
  'Blue Blasters',
  'Emerald Eagles',
  'Amber Lions',
  'Purple Panthers',
  'Teal Titans',
  'Rose Royals',
  'Silver Stallions',
]

export const PLAYER_ROLES: PlayerRole[] = ['Batter', 'Bowler', 'All-rounder', 'Wicket-keeper']

// Starting sets, in auction order. Organisers can rename, reorder, add and remove them.
export const DEFAULT_SET_NAMES = ['Marquee', 'Batters', 'Bowlers', 'All-rounders', 'Wicket-keepers']

// The default set for each role, used to pre-fill a new player's set.
export const ROLE_SET_NAMES: Record<PlayerRole, string> = {
  Batter: 'Batters',
  Bowler: 'Bowlers',
  'All-rounder': 'All-rounders',
  'Wicket-keeper': 'Wicket-keepers',
}

export const BATTING_STYLES: BattingStyle[] = ['Right-hand', 'Left-hand']

export const BOWLING_STYLES: BowlingStyle[] = [
  'Does not bowl',
  'Right-arm fast',
  'Right-arm medium',
  'Left-arm fast',
  'Left-arm medium',
  'Off spin',
  'Leg spin',
  'Left-arm spin',
]
