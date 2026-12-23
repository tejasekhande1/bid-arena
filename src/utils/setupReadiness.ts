import type { Player, PlayerSet, Team, TournamentSettings } from '../types/tournament.ts'

export const SETUP_AREAS = ['tournament', 'teams', 'sets', 'players'] as const

export type SetupArea = (typeof SETUP_AREAS)[number]

export interface SetupIssue {
  area: SetupArea
  message: string
}

interface SetupSnapshot {
  settings: TournamentSettings
  teams: Team[]
  sets: PlayerSet[]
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

export type BasePriceSource = 'player' | 'set' | 'default'

// A player's own base price wins, then their set's, then the tournament default.
export function resolveBasePrice(
  player: Player,
  settings: TournamentSettings,
  sets: PlayerSet[],
): { price: number; source: BasePriceSource } {
  if (player.basePrice !== null) return { price: player.basePrice, source: 'player' }
  const setPrice = sets.find((item) => item.id === player.setId)?.basePrice ?? null
  if (setPrice !== null) return { price: setPrice, source: 'set' }
  return { price: settings.defaultBasePrice, source: 'default' }
}

function countDuplicates(names: string[]): string[] {
  const seen = new Set<string>()
  const duplicates = new Set<string>()
  for (const name of names) {
    const key = name.trim().toLowerCase()
    if (!key) continue
    if (seen.has(key)) duplicates.add(name.trim())
    seen.add(key)
  }
  return [...duplicates]
}

// Everything that must be true before Start Auction opens the captain draw (plan R1.3).
export function getSetupIssues({ settings, teams, sets, players }: SetupSnapshot): SetupIssue[] {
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

  for (const name of countDuplicates(teams.map((team) => team.name))) {
    issues.push({ area: 'teams', message: `Two teams are both called ${name}.` })
  }

  if (sets.length === 0) {
    issues.push({ area: 'sets', message: 'Add at least one player set.' })
  }
  const unnamedSets = sets.filter((item) => !item.name.trim()).length
  if (unnamedSets > 0) {
    issues.push({
      area: 'sets',
      message: `${unnamedSets} ${unnamedSets === 1 ? 'set has' : 'sets have'} no name.`,
    })
  }
  for (const name of countDuplicates(sets.map((item) => item.name))) {
    issues.push({ area: 'sets', message: `Two sets are both called ${name}.` })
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

  const setIds = new Set(sets.map((item) => item.id))
  const withoutSet = players.filter(
    (player) => !player.isIconic && (player.setId === null || !setIds.has(player.setId)),
  ).length
  if (withoutSet > 0) {
    issues.push({
      area: 'players',
      message: `${withoutSet} ${withoutSet === 1 ? 'player is' : 'players are'} not in a set.`,
    })
  }

  // Every player must be sold, so the squads must have room for the whole pool and the
  // purses must cover every base price.
  const auctionPlayers = players.filter((player) => !player.isIconic)
  const places = settings.teamCount * (settings.maxSquadSize - 1)
  if (auctionPlayers.length > places) {
    issues.push({
      area: 'players',
      message: `${auctionPlayers.length} players are up for auction, but squads of ${settings.maxSquadSize} have room for ${places}. Raise the maximum squad or remove ${auctionPlayers.length - places}.`,
    })
  }
  const totalBase = auctionPlayers.reduce(
    (sum, player) => sum + resolveBasePrice(player, settings, sets).price,
    0,
  )
  const totalPurse = settings.teamCount * settings.budgetPerTeam
  if (totalBase > totalPurse) {
    issues.push({
      area: 'players',
      message: `Base prices are too high: all auction players together cost ${totalBase} points at base price, more than the ${totalPurse} points across all purses.`,
    })
  }

  return issues
}
