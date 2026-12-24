import type { Allocation, Bid, CaptainPick, Sale } from '../stores/auctionStore.ts'
import type { Player, PlayerSet, Team, TournamentSettings } from '../types/tournament.ts'
import { canPlaceAll, type SquadOpening } from './placement.ts'
import { randomIndex, shuffle } from './random.ts'
import { resolveBasePrice } from './setupReadiness.ts'

export interface TeamStanding {
  team: Team
  captain: Player | undefined
  purchases: Sale[]
  spent: number
  remaining: number
  // Captain plus purchases.
  squadSize: number
  // Places left before the maximum squad.
  room: number
  full: boolean
  // Purchases still needed to reach the minimum squad.
  neededForMinimum: number
}

export function teamStandings(
  teams: Team[],
  picks: CaptainPick[],
  sales: Sale[],
  players: Player[],
  settings: TournamentSettings,
): TeamStanding[] {
  const playerById = new Map(players.map((player) => [player.id, player]))
  return teams.map((team) => {
    const purchases = sales.filter((sale) => sale.teamId === team.id)
    const spent = purchases.reduce((sum, sale) => sum + sale.price, 0)
    const captainId = picks.find((pick) => pick.teamId === team.id)?.playerId
    const squadSize = (captainId ? 1 : 0) + purchases.length
    return {
      team,
      captain: captainId ? playerById.get(captainId) : undefined,
      purchases,
      spent,
      remaining: settings.budgetPerTeam - spent,
      squadSize,
      room: Math.max(0, settings.maxSquadSize - squadSize),
      full: squadSize >= settings.maxSquadSize,
      neededForMinimum: Math.max(0, settings.minSquadSize - squadSize),
    }
  })
}

function openingOf(standing: TeamStanding): SquadOpening {
  return { room: standing.room, need: standing.neededForMinimum, budget: standing.remaining }
}

// Reserve budget (plan Q2): the most a team can pay for this player while every player left
// after it can still be sold at base price, this team included. That keeps the money for its
// remaining minimum buys, and for any players the other teams have no room or money to take,
// so no player is left that nobody can pay for. When others have plenty of room this is the
// plan's rule: remaining purse less the cheapest base prices for its other minimum buys.
export function maxBid(
  standing: TeamStanding,
  standings: TeamStanding[],
  pricesLeftAfterThis: number[],
): number {
  const others = standings.filter((other) => other.team.id !== standing.team.id).map(openingOf)
  const room = Math.max(0, standing.room - 1)
  const need = Math.max(0, standing.neededForMinimum - 1)
  const keeps = (budget: number) =>
    canPlaceAll([...others, { room, need, budget }], pricesLeftAfterThis)
  // Used when the search cannot help: too large to finish, or no split works even if the team
  // keeps its whole purse (only after setup was edited mid-auction before this check existed).
  const plainRule = () =>
    standing.remaining -
    [...pricesLeftAfterThis]
      .sort((a, b) => a - b)
      .slice(0, need)
      .reduce((sum, price) => sum + price, 0)

  if (keeps(standing.remaining) !== true) return plainRule()

  // Smallest amount the team must keep back; keeping more never hurts.
  let low = 0
  let high = standing.remaining
  while (low < high) {
    const mid = Math.floor((low + high) / 2)
    const result = keeps(mid)
    if (result === undefined) return plainRule()
    if (result) high = mid
    else low = mid + 1
  }
  return standing.remaining - low
}

export interface FairShareHold {
  // Teams still short of the minimum squad, with how many each needs.
  waiting: { team: Team; needs: number }[]
  needed: number
  left: number
}

// Fair share: a team that has reached its minimum squad may only keep buying while enough
// players remain for every other team to reach theirs. Returns why it is held, or null.
export function fairShareHold(
  standing: TeamStanding,
  standings: TeamStanding[],
  playersLeftAfterThis: number,
): FairShareHold | null {
  if (standing.neededForMinimum > 0) return null
  const waiting = standings
    .filter((other) => other.team.id !== standing.team.id && other.neededForMinimum > 0)
    .map((other) => ({ team: other.team, needs: other.neededForMinimum }))
  const needed = waiting.reduce((sum, item) => sum + item.needs, 0)
  return playersLeftAfterThis < needed ? { waiting, needed, left: playersLeftAfterThis } : null
}

// "Team 2 and Team 3 need 4 more players to reach 6; 3 left after this one."
export function describeHold(hold: FairShareHold, minSquadSize: number): string {
  const names = hold.waiting.map((item) => item.team.name)
  const who = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]
  return `${who} ${names.length > 1 ? 'need' : 'needs'} ${hold.needed} more ${
    hold.needed === 1 ? 'player' : 'players'
  } to reach ${minSquadSize}; ${hold.left} left after this one.`
}

export function basePrices(
  playerIds: string[],
  players: Player[],
  sets: PlayerSet[],
  settings: TournamentSettings,
): number[] {
  const playerById = new Map(players.map((player) => [player.id, player]))
  return playerIds
    .map((id) => playerById.get(id))
    .filter((player): player is Player => player !== undefined)
    .map((player) => resolveBasePrice(player, settings, sets).price)
}

export function nextBidAmount(bids: Bid[], basePrice: number, step: number): number {
  const highest = bids.at(-1)
  return highest ? highest.amount + step : basePrice
}

// Why a team cannot bid this amount right now, or null when the bid is allowed (plan R4.4).
export function bidProblem(
  standing: TeamStanding,
  amount: number,
  bids: Bid[],
  basePrice: number,
  cap: number,
  reservedForOthers = false,
): string | null {
  const highest = bids.at(-1)
  if (standing.full) return 'Squad full'
  if (highest?.teamId === standing.team.id) return 'Leading'
  if (reservedForOthers) return 'Held for others'
  if (!Number.isInteger(amount) || amount < 1) return 'Enter a whole number'
  if (!highest && amount < basePrice) return `Opens at ${basePrice}`
  if (highest && amount <= highest.amount) return `Must beat ${highest.amount}`
  if (amount > cap) return cap < (highest ? highest.amount + 1 : basePrice) ? 'Out of budget' : `Max ${cap}`
  return null
}

// Set by set in the order of the Sets tab, random within each set (plan Q7).
export function buildRoundOrder(playerIds: string[], players: Player[], sets: PlayerSet[]): string[] {
  const playerById = new Map(players.map((player) => [player.id, player]))
  const known = new Set(sets.map((item) => item.id))
  const bySet = sets.map((item) =>
    shuffle(playerIds.filter((id) => playerById.get(id)?.setId === item.id)),
  )
  const withoutSet = shuffle(
    playerIds.filter((id) => !known.has(playerById.get(id)?.setId ?? '')),
  )
  return [...bySet.flat(), ...withoutSet]
}

// Plan Q1: after a round in which nobody bid, each remaining player goes at base price to a
// team drawn at random. Teams below the minimum squad are drawn first; a team must have room
// and be able to pay while keeping its reserve. Players nobody can take stay unsold.
export function allocateByDraw(
  playerIds: string[],
  standings: TeamStanding[],
  players: Player[],
  sets: PlayerSet[],
  settings: TournamentSettings,
): Allocation[] {
  const playerById = new Map(players.map((player) => [player.id, player]))
  const order = buildRoundOrder(playerIds, players, sets)
  const teams = standings.map((standing) => ({ ...standing }))
  const allocations: Allocation[] = []

  order.forEach((playerId, index) => {
    const player = playerById.get(playerId)
    if (!player) return
    const price = resolveBasePrice(player, settings, sets).price
    const pricesLeft = basePrices(order.slice(index + 1), players, sets, settings)
    const withRoom = teams.filter((team) => !team.full && team.remaining >= price)
    const affordable = withRoom.filter((team) => maxBid(team, teams, pricesLeft) >= price)
    const pool = affordable.length > 0 ? affordable : withRoom
    const short = pool.filter((team) => team.neededForMinimum > 0)
    const candidates = short.length > 0 ? short : pool
    if (candidates.length === 0) return

    const team = candidates[randomIndex(candidates.length)]
    allocations.push({ playerId, teamId: team.team.id, price })
    team.remaining -= price
    team.squadSize += 1
    team.room = Math.max(0, settings.maxSquadSize - team.squadSize)
    team.full = team.squadSize >= settings.maxSquadSize
    team.neededForMinimum = Math.max(0, settings.minSquadSize - team.squadSize)
  })

  return allocations
}
