import type { Player, Team, TournamentSettings } from '../types/tournament.ts'

export const SETUP_AREAS = ['tournament', 'teams', 'players'] as const

export type SetupArea = (typeof SETUP_AREAS)[number]

export interface SetupIssue {
  area: SetupArea
  message: string
}

interface SetupSnapshot {
  settings: TournamentSettings
  teams: Team[]
  players: Player[]
}

// Enough players for every team to reach its minimum squad, captains included.
export function minimumPlayers(settings: TournamentSettings): number {
  return settings.teamCount * settings.minSquadSize
}

// Auction buys per team: the squad limits minus the captain.
export function purchaseRange(settings: TournamentSettings): { min: number; max: number } {
  return { min: settings.minSquadSize - 1, max: settings.maxSquadSize - 1 }
}

export function effectiveBasePrice(player: Player, settings: TournamentSettings): number {
  return player.basePrice ?? settings.defaultBasePrice
}

// Everything that must be true before Start Auction opens the captain draw (plan R1.3).
export function getSetupIssues({ settings, teams, players }: SetupSnapshot): SetupIssue[] {
  const issues: SetupIssue[] = []

  if (!settings.tournamentName.trim()) {
    issues.push({ area: 'tournament', message: 'Give the tournament a name.' })
  }

  const unnamed = teams.filter((team) => !team.name.trim()).length
  if (unnamed > 0) {
    issues.push({
      area: 'teams',
      message: `${unnamed} ${unnamed === 1 ? 'team has' : 'teams have'} no name.`,
    })
  }

  const seenNames = new Set<string>()
  for (const team of teams) {
    const key = team.name.trim().toLowerCase()
    if (!key) continue
    if (seenNames.has(key)) {
      issues.push({ area: 'teams', message: `Two teams are both called ${team.name.trim()}.` })
    }
    seenNames.add(key)
  }

  const needed = minimumPlayers(settings)
  if (players.length < needed) {
    issues.push({
      area: 'players',
      message: `${needed - players.length} more players needed (${players.length} entered, at least ${needed} required).`,
    })
  }

  const iconic = players.filter((player) => player.isIconic).length
  if (iconic !== settings.teamCount) {
    issues.push({
      area: 'players',
      message: `Flag exactly ${settings.teamCount} iconic players, one captain per team (${iconic} flagged).`,
    })
  }

  // Every team must be able to make its minimum buys: the cheapest players
  // for all minimum slots must fit inside the combined purses.
  const openSlots = settings.teamCount * purchaseRange(settings).min
  const auctionPrices = players
    .filter((player) => !player.isIconic)
    .map((player) => effectiveBasePrice(player, settings))
    .sort((a, b) => a - b)
  if (auctionPrices.length >= openSlots) {
    const minimumSpend = auctionPrices.slice(0, openSlots).reduce((sum, price) => sum + price, 0)
    const totalPurse = settings.teamCount * settings.budgetPerTeam
    if (minimumSpend > totalPurse) {
      issues.push({
        area: 'players',
        message: `Base prices are too high: the ${openSlots} cheapest players cost ${minimumSpend} points, more than the ${totalPurse} points across all purses.`,
      })
    }
  }

  return issues
}
