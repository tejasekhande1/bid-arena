import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { CaptainPick, Sale } from '../src/stores/auctionStore.ts'
import type { Player, PlayerSet, Team, TournamentSettings } from '../src/types/tournament.ts'
import {
  allocateByDraw,
  basePrices,
  bidProblem,
  buildRoundOrder,
  fairShareHold,
  maxBid,
  teamStandings,
} from '../src/utils/auctionRules.ts'
import { canPlaceAll } from '../src/utils/placement.ts'
import { getSetupIssues, resolveBasePrice } from '../src/utils/setupReadiness.ts'

const SETS: PlayerSet[] = [
  { id: 'marquee', name: 'Marquee', basePrice: null },
  { id: 'rest', name: 'Rest', basePrice: null },
]

// A marquee set at three times the default price.
const PRICED_SETS: PlayerSet[] = [
  { id: 'marquee', name: 'Marquee', basePrice: 150 },
  { id: 'rest', name: 'Rest', basePrice: null },
]

function player(id: string, fields: Partial<Player> = {}): Player {
  return {
    id,
    name: id,
    employeeId: '',
    role: 'Batter',
    battingStyle: 'Right-hand',
    bowlingStyle: 'Does not bowl',
    basePrice: null,
    setId: 'rest',
    isIconic: false,
    ...fields,
  }
}

interface Tournament {
  settings: TournamentSettings
  teams: Team[]
  players: Player[]
  picks: CaptainPick[]
  pool: string[]
}

function tournament(settings: Partial<TournamentSettings>, poolSize: number): Tournament {
  const full: TournamentSettings = {
    tournamentName: 'Test League 2027',
    teamCount: 2,
    minSquadSize: 3,
    maxSquadSize: 5,
    budgetPerTeam: 300,
    defaultBasePrice: 50,
    bidIncrement: 10,
    ...settings,
  }
  const teams = Array.from({ length: full.teamCount }, (_, i) => ({
    id: `t${i}`,
    name: `Team ${i + 1}`,
    colour: '#ffffff',
  }))
  const captains = teams.map((team) => player(`c-${team.id}`, { isIconic: true, setId: null }))
  const pool = Array.from({ length: poolSize }, (_, i) => player(`p${i}`))
  return {
    settings: full,
    teams,
    players: [...captains, ...pool],
    picks: teams.map((team, i) => ({ teamId: team.id, playerId: captains[i].id, drawnAt: '' })),
    pool: pool.map((item) => item.id),
  }
}

// Deterministic choices for the simulated bidders.
function seeded(seed: number): () => number {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Runs a whole auction with the same rules the auction screen applies: one bid per player from a
// random team that may bid, at a random amount up to its cap, or unsold when nobody may.
// Returns the players left unsold when no further round or draw can place them.
function simulate(t: Tournament, random: () => number, sets: PlayerSet[] = SETS): string[] {
  const sales: Sale[] = []
  let queue = buildRoundOrder(t.pool, t.players, sets)
  for (let round = 1; round <= 30; round++) {
    const unsold: string[] = []
    let soldThisRound = 0
    queue.forEach((playerId, index) => {
      const current = t.players.find((item) => item.id === playerId)!
      const base = resolveBasePrice(current, t.settings, sets).price
      const left = [...queue.slice(index + 1), ...unsold]
      const pricesLeft = basePrices(left, t.players, sets, t.settings)
      const standings = teamStandings(t.teams, t.picks, sales, t.players, t.settings)
      const open = standings
        .map((standing) => ({ standing, cap: maxBid(standing, standings, pricesLeft) }))
        .filter(
          ({ standing, cap }) =>
            bidProblem(standing, base, [], base, cap, fairShareHold(standing, standings, left.length) !== null) ===
            null,
        )
      if (open.length === 0) {
        unsold.push(playerId)
        return
      }
      const { standing, cap } = open[Math.floor(random() * open.length)]
      const steps = Math.floor((cap - base) / t.settings.bidIncrement)
      const price = base + Math.floor(random() * (steps + 1)) * t.settings.bidIncrement
      sales.push({ playerId, teamId: standing.team.id, price, round, at: '' })
      soldThisRound++
    })
    if (unsold.length === 0) return []
    if (soldThisRound === 0) {
      const standings = teamStandings(t.teams, t.picks, sales, t.players, t.settings)
      const placed = allocateByDraw(unsold, standings, t.players, sets, t.settings)
      if (placed.length === 0) return unsold
      for (const item of placed) sales.push({ ...item, round, allocated: true, at: '' })
      const placedIds = new Set(placed.map((item) => item.playerId))
      queue = unsold.filter((id) => !placedIds.has(id))
      if (queue.length === 0) return []
    } else {
      queue = buildRoundOrder(unsold, t.players, sets)
    }
  }
  return queue
}

describe('reserve budget', () => {
  it('keeps the first-purchase cap from plan Q2 when other teams have plenty of room', () => {
    const t = tournament({ teamCount: 4, minSquadSize: 6, maxSquadSize: 8, budgetPerTeam: 1000 }, 24)
    const standings = teamStandings(t.teams, t.picks, [], t.players, t.settings)
    const pricesLeft = basePrices(t.pool.slice(1), t.players, SETS, t.settings)
    assert.equal(maxBid(standings[0], standings, pricesLeft), 800)
  })

  // The case found in review: team 1 reached its minimum, spent everything on a third buy, and
  // team 2 filled up, leaving the last player with nobody who could pay for it.
  it('stops a team spending the money it needs for players nobody else can take', () => {
    const t = tournament({}, 8)
    const sales: Sale[] = [
      { playerId: 'p0', teamId: 't0', price: 50, round: 1, at: '' },
      { playerId: 'p1', teamId: 't0', price: 50, round: 1, at: '' },
    ]
    const standings = teamStandings(t.teams, t.picks, sales, t.players, t.settings)
    // Five players are left after p2; team 2 has room for four, so team 1 must keep 50.
    const pricesLeft = basePrices(t.pool.slice(3), t.players, SETS, t.settings)
    assert.equal(maxBid(standings[0], standings, pricesLeft), 150)
    assert.equal(bidProblem(standings[0], 200, [], 50, 150), 'Max 150')
  })

  it('counts a broke team as unable to take players, even with room', () => {
    const t = tournament({ teamCount: 3, minSquadSize: 2, maxSquadSize: 4, budgetPerTeam: 200 }, 6)
    const sales: Sale[] = [{ playerId: 'p0', teamId: 't1', price: 200, round: 1, at: '' }]
    const standings = teamStandings(t.teams, t.picks, sales, t.players, t.settings)
    // Team 2 has room for two more but 0 points; team 3 can take three. Team 1 bidding on p1
    // leaves four players, so it must keep enough for one of them.
    const pricesLeft = basePrices(t.pool.slice(2), t.players, SETS, t.settings)
    assert.equal(maxBid(standings[0], standings, pricesLeft), 150)
  })
})

describe('every player is sold', () => {
  it('finishes the review scenario', () => {
    const t = tournament({}, 8)
    for (let seed = 1; seed <= 300; seed++) {
      assert.deepEqual(simulate(t, seeded(seed)), [], `seed ${seed}`)
    }
  })

  it('finishes random auctions at a single base price', () => {
    const shapes: [Partial<TournamentSettings>, number][] = [
      [{ teamCount: 4, minSquadSize: 6, maxSquadSize: 8, budgetPerTeam: 1000 }, 28],
      [{ teamCount: 4, minSquadSize: 6, maxSquadSize: 8, budgetPerTeam: 400 }, 26],
      [{ teamCount: 3, minSquadSize: 2, maxSquadSize: 6, budgetPerTeam: 300 }, 15],
      [{ teamCount: 6, minSquadSize: 4, maxSquadSize: 5, budgetPerTeam: 250 }, 24],
    ]
    for (const [settings, poolSize] of shapes) {
      const t = tournament(settings, poolSize)
      assert.deepEqual(getSetupIssues({ ...t, sets: SETS }), [])
      for (let seed = 1; seed <= 200; seed++) {
        assert.deepEqual(simulate(t, seeded(seed)), [], `${JSON.stringify(settings)} seed ${seed}`)
      }
    }
  })

  // Pricing the reserve at the cheapest player alone still got stuck here: 19 in 2000 auctions
  // at a purse of 1000 and 949 in 2000 at 600, with a marquee player left that nobody could pay.
  it('finishes random auctions with a dearer marquee set', () => {
    const shapes: [Partial<TournamentSettings>, number][] = [
      [{ teamCount: 4, minSquadSize: 6, maxSquadSize: 8, budgetPerTeam: 1000 }, 28],
      [{ teamCount: 4, minSquadSize: 6, maxSquadSize: 8, budgetPerTeam: 600 }, 26],
    ]
    for (const [settings, poolSize] of shapes) {
      const t = tournament(settings, poolSize)
      for (const item of t.players.filter((p) => !p.isIconic).slice(0, 6)) item.setId = 'marquee'
      assert.deepEqual(getSetupIssues({ ...t, sets: PRICED_SETS }), [])
      for (let seed = 1; seed <= 300; seed++) {
        assert.deepEqual(
          simulate(t, seeded(seed), PRICED_SETS),
          [],
          `${JSON.stringify(settings)} seed ${seed}`,
        )
      }
    }
  })
})

describe('placement search', () => {
  // Giving the 100 to the richer team first fails; the search must find the other split.
  it('finds a split a richest-first greedy would miss', () => {
    const squads = [
      { room: 1, need: 0, budget: 100 },
      { room: 2, need: 0, budget: 110 },
    ]
    assert.equal(canPlaceAll(squads, [100, 55, 55]), true)
    assert.equal(canPlaceAll(squads, [100, 60, 55]), false)
  })

  it('requires every team to reach its minimum', () => {
    const squads = [
      { room: 3, need: 0, budget: 500 },
      { room: 3, need: 1, budget: 500 },
    ]
    assert.equal(canPlaceAll(squads, [50]), true)
    assert.equal(canPlaceAll([squads[1], { ...squads[0], need: 1 }], [50]), false)
  })
})

describe('setup checks', () => {
  it('flags a player priced above what any team can bid after its reserve', () => {
    const t = tournament({ teamCount: 4, minSquadSize: 6, maxSquadSize: 8, budgetPerTeam: 1000 }, 24)
    t.players[t.players.length - 1].basePrice = 900
    const issues = getSetupIssues({ ...t, sets: SETS }).map((issue) => issue.message)
    assert.ok(
      issues.some((message) => message.includes('No team can bid more than 800') && message.includes('p23')),
      issues.join('\n'),
    )
  })

  it('flags purses that cover the total but not enough players each', () => {
    const t = tournament({ teamCount: 4, minSquadSize: 2, maxSquadSize: 8, budgetPerTeam: 120 }, 9)
    const issues = getSetupIssues({ ...t, sets: SETS }).map((issue) => issue.message)
    assert.ok(
      issues.some((message) => message.includes('cannot all be bought at base price')),
      issues.join('\n'),
    )
  })
})
