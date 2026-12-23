export interface TournamentSettings {
  tournamentName: string
  teamCount: number
  // Squad limits with the captain included; a team buys one fewer at auction.
  minSquadSize: number
  maxSquadSize: number
  budgetPerTeam: number
  defaultBasePrice: number
  bidIncrement: number
}

export interface Team {
  id: string
  name: string
  colour: string
}

export type PlayerRole = 'Batter' | 'Bowler' | 'All-rounder' | 'Wicket-keeper'

export type BattingStyle = 'Right-hand' | 'Left-hand'

export type BowlingStyle =
  | 'Does not bowl'
  | 'Right-arm fast'
  | 'Right-arm medium'
  | 'Left-arm fast'
  | 'Left-arm medium'
  | 'Off spin'
  | 'Leg spin'
  | 'Left-arm spin'

export interface Player {
  id: string
  name: string
  employeeId: string
  role: PlayerRole
  battingStyle: BattingStyle
  bowlingStyle: BowlingStyle
  // null means the tournament's default base price applies.
  basePrice: number | null
  isIconic: boolean
}

export type PlayerInput = Omit<Player, 'id'>
