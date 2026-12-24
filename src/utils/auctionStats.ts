import type { Bid, Sale } from '../stores/auctionStore.ts'
import type { Player, Team } from '../types/tournament.ts'
import type { TeamStanding } from './auctionRules.ts'

export type BasePriceOf = (playerId: string) => number

// Two teams trading this many bids in a row counts as a bidding war.
export const BIDDING_WAR_BIDS = 4
// A sale this many times its base price earns a multiple badge.
const MULTIPLE_BADGE_FROM = 2

// "2.4x", "3x": one decimal, dropped when it is zero.
export function formatMultiple(price: number, base: number): string {
  const ratio = Math.round((price / base) * 10) / 10
  return `${ratio}x`
}

// Sales won in the room; players placed by draw went at base price without a bid.
function biddenSales(sales: Sale[]): Sale[] {
  return sales.filter((sale) => !sale.allocated)
}

export interface BiddingWar {
  // The leader first, then the team chasing it.
  teamIds: [string, string]
  bids: number
}

// The trailing run of bids that alternate between the same two teams.
export function biddingWar(bids: Bid[]): BiddingWar | null {
  const last = bids.at(-1)
  const previous = bids.at(-2)
  if (!last || !previous || last.teamId === previous.teamId) return null
  let run = 2
  for (let i = bids.length - 3; i >= 0; i--) {
    const expected = (bids.length - 1 - i) % 2 === 0 ? last.teamId : previous.teamId
    if (bids[i].teamId !== expected) break
    run++
  }
  return run >= BIDDING_WAR_BIDS ? { teamIds: [last.teamId, previous.teamId], bids: run } : null
}

// The highest price paid so far, for the "new record" flag while bids come in.
export function recordPrice(sales: Sale[]): number | null {
  const bidden = biddenSales(sales)
  return bidden.length > 0 ? Math.max(...bidden.map((sale) => sale.price)) : null
}

// Short labels for the SOLD screen. `earlier` is every sale before this one.
export function saleBadges(sale: Sale, earlier: Sale[], basePrice: number): string[] {
  const badges: string[] = []
  const record = recordPrice(earlier)
  if (record === null) badges.push('First sale')
  else if (sale.price > record) badges.push('Record buy')
  if (basePrice > 0 && sale.price >= basePrice * MULTIPLE_BADGE_FROM) {
    badges.push(`${formatMultiple(sale.price, basePrice)} base price`)
  }
  if (sale.price === basePrice) badges.push('At base price')
  if ((sale.bidCount ?? 0) >= BIDDING_WAR_BIDS + 2) badges.push(`${sale.bidCount} bids`)
  return badges
}

export interface TickerItem {
  label: string
  text: string
  teamId?: string
}

interface TickerInput {
  sales: Sale[]
  standings: TeamStanding[]
  players: Map<string, Player>
  teams: Map<string, Team>
  basePriceOf: BasePriceOf
  playersLeft: number
}

// Running facts for the strip along the bottom of the auction screen.
export function tickerItems({
  sales,
  standings,
  players,
  teams,
  basePriceOf,
  playersLeft,
}: TickerInput): TickerItem[] {
  const items: TickerItem[] = []
  const name = (id: string) => players.get(id)?.name ?? 'Unknown player'
  const teamName = (id: string) => teams.get(id)?.name ?? 'Unknown team'
  const bidden = biddenSales(sales)

  if (bidden.length > 0) {
    const top = bidden.reduce((best, sale) => (sale.price > best.price ? sale : best))
    items.push({
      label: 'Most expensive',
      text: `${name(top.playerId)} · ${top.price} to ${teamName(top.teamId)}`,
      teamId: top.teamId,
    })
    const total = bidden.reduce((sum, sale) => sum + sale.price, 0)
    const aboveBase = bidden.filter((sale) => sale.price > basePriceOf(sale.playerId)).length
    items.push({
      label: 'Sold so far',
      text: `${bidden.length} ${bidden.length === 1 ? 'player' : 'players'} for ${total} points, average ${Math.round(total / bidden.length)}`,
    })
    items.push({ label: 'Above base price', text: `${aboveBase} of ${bidden.length} sales` })
  }

  const richest = standings.reduce<TeamStanding | undefined>(
    (best, s) => (!best || s.remaining > best.remaining ? s : best),
    undefined,
  )
  const poorest = standings.reduce<TeamStanding | undefined>(
    (best, s) => (!best || s.remaining < best.remaining ? s : best),
    undefined,
  )
  // While every purse is still level there is no biggest or smallest to report.
  if (richest && poorest && richest.remaining > poorest.remaining) {
    items.push({
      label: 'Biggest purse',
      text: `${richest.team.name} · ${richest.remaining}`,
      teamId: richest.team.id,
    })
    items.push({
      label: 'Smallest purse',
      text: `${poorest.team.name} · ${poorest.remaining}`,
      teamId: poorest.team.id,
    })
  }

  // Before the first sale there are no prices to report, so the strip introduces the captains.
  if (bidden.length === 0) {
    for (const { team, captain } of standings) {
      if (captain) items.push({ label: 'Captain', text: `${captain.name} · ${team.name}`, teamId: team.id })
    }
  }

  for (const sale of bidden.slice(-3).reverse()) {
    items.push({
      label: 'Sold',
      text: `${name(sale.playerId)} · ${sale.price} to ${teamName(sale.teamId)}`,
      teamId: sale.teamId,
    })
  }

  items.push({
    label: 'Still to come',
    text: `${playersLeft} ${playersLeft === 1 ? 'player' : 'players'}`,
  })
  return items
}

export interface Award {
  id: string
  title: string
  winner: string
  detail: string
  teamId?: string
}

// The end-of-auction awards, in reveal order. Each sale wins at most once, so later awards
// pick from the sales not yet honoured, and awards without a fair winner are left out.
export function auctionAwards(
  sales: Sale[],
  standings: TeamStanding[],
  players: Map<string, Player>,
  basePriceOf: BasePriceOf,
  budget: number,
): Award[] {
  const awards: Award[] = []
  const name = (id: string) => players.get(id)?.name ?? 'Unknown player'
  const teamName = (id: string) => standings.find((s) => s.team.id === id)?.team.name ?? ''
  const bidden = biddenSales(sales)
  const honoured = new Set<string>()

  function saleAward(id: string, title: string, sale: Sale | undefined, detail: (s: Sale) => string) {
    if (!sale || honoured.has(sale.playerId)) return
    honoured.add(sale.playerId)
    awards.push({
      id,
      title,
      winner: name(sale.playerId),
      detail: `${detail(sale)} · ${teamName(sale.teamId)}`,
      teamId: sale.teamId,
    })
  }

  const open = () => bidden.filter((sale) => !honoured.has(sale.playerId))
  // Ties go to the earlier sale: it set the mark first.
  const pick = (score: (sale: Sale) => number) =>
    open().reduce<Sale | undefined>(
      (best, sale) => (!best || score(sale) > score(best) ? sale : best),
      undefined,
    )
  const ratio = (sale: Sale) => sale.price / Math.max(1, basePriceOf(sale.playerId))

  saleAward('top-buy', 'Most expensive buy', pick((s) => s.price), (s) => `${s.price} points`)

  const premium = pick(ratio)
  if (premium && ratio(premium) >= MULTIPLE_BADGE_FROM) {
    saleAward(
      'premium',
      'Biggest premium',
      premium,
      (s) => `${formatMultiple(s.price, basePriceOf(s.playerId))} the base price of ${basePriceOf(s.playerId)}`,
    )
  }

  // The best-rated player (highest base price) who went for the smallest multiple.
  const steal = open().reduce<Sale | undefined>((best, sale) => {
    if (!best) return sale
    const [r, bestR] = [ratio(sale), ratio(best)]
    if (r !== bestR) return r < bestR ? sale : best
    return basePriceOf(sale.playerId) > basePriceOf(best.playerId) ? sale : best
  }, undefined)
  saleAward('steal', 'Steal of the auction', steal, (s) =>
    s.price === basePriceOf(s.playerId)
      ? `${s.price} points, at base price`
      : `${s.price} points on a base of ${basePriceOf(s.playerId)}`,
  )

  const contested = pick((s) => s.bidCount ?? 0)
  if (contested && (contested.bidCount ?? 0) >= 2) {
    saleAward('contested', 'Most contested', contested, (s) => `${s.bidCount} bids, ${s.price} points`)
  }

  if (standings.length > 1) {
    const spender = standings.reduce((best, s) => (s.spent > best.spent ? s : best))
    const saver = standings.reduce((best, s) => (s.remaining > best.remaining ? s : best))
    if (spender.spent > 0) {
      awards.push({
        id: 'spender',
        title: 'Biggest spender',
        winner: spender.team.name,
        detail: `${spender.spent} of ${budget} points spent on ${spender.purchases.length} players`,
        teamId: spender.team.id,
      })
    }
    if (saver.team.id !== spender.team.id) {
      awards.push({
        id: 'saver',
        title: 'Shrewdest team',
        winner: saver.team.name,
        detail: `${saver.purchases.length} players with ${saver.remaining} points still in the purse`,
        teamId: saver.team.id,
      })
    }
  }
  return awards
}
