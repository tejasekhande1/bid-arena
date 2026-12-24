import type { Player, PlayerSet, Team, TournamentSettings } from '../types/tournament.ts'
import { canPlaceAll } from './placement.ts'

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
  const prices = auctionPlayers.map((player) => resolveBasePrice(player, settings, sets).price)
  const totalBase = prices.reduce((sum, price) => sum + price, 0)
  const totalPurse = settings.teamCount * settings.budgetPerTeam
  if (totalBase > totalPurse) {
    issues.push({
      area: 'players',
      message: `Base prices are too high: all auction players together cost ${totalBase} points at base price, more than the ${totalPurse} points across all purses.`,
    })
  }

  // A team keeps a reserve for its other minimum buys (plan Q2), so a player priced above
  // what is left after that reserve can never be bought, and the auction could never finish.
  const cheapestFirst = [...prices].sort((a, b) => a - b)
  const reserve = cheapestFirst
    .slice(0, Math.max(0, purchaseRange(settings).min - 1))
    .reduce((sum, price) => sum + price, 0)
  const highestBid = settings.budgetPerTeam - reserve
  const unaffordable = auctionPlayers.filter(
    (player) => resolveBasePrice(player, settings, sets).price > highestBid,
  )
  if (unaffordable.length > 0) {
    const names = unaffordable.map((player) => player.name)
    const listed =
      names.length > 3
        ? `${names.slice(0, 3).join(', ')} and ${names.length - 3} more`
        : names.join(', ')
    issues.push({
      area: 'players',
      message: `No team can bid more than ${highestBid} on one player once it keeps its reserve for the other minimum buys, so ${unaffordable.length === 1 ? 'this base price is' : 'these base prices are'} too high: ${listed}.`,
    })
  }

  // The purses must cover the players team by team, not only in total: four purses of 120
  // cover nine players at 50 in total, but each pays for only two. Checked last, so it speaks
  // only when the simpler player checks above have nothing to say.
  if (auctionPlayers.length > 0 && !issues.some((issue) => issue.area === 'players')) {
    const buys = purchaseRange(settings)
    const teamsAtStart = Array.from({ length: settings.teamCount }, () => ({
      room: buys.max,
      need: buys.min,
      budget: settings.budgetPerTeam,
    }))
    if (canPlaceAll(teamsAtStart, prices) === false) {
      issues.push({
        area: 'players',
        message: `The auction players cannot all be bought at base price: however they are split, some team would need more than its ${settings.budgetPerTeam}-point purse or a squad outside ${settings.minSquadSize} to ${settings.maxSquadSize}. Raise the purse or lower base prices.`,
      })
    }
  }

  return issues
}
