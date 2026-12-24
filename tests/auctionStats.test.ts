import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { Bid, Sale } from '../src/stores/auctionStore.ts'
import type { Player, Team } from '../src/types/tournament.ts'
import type { TeamStanding } from '../src/utils/auctionRules.ts'
import {
  auctionAwards,
  biddingWar,
  formatMultiple,
  recordPrice,
  saleBadges,
  tickerItems,
} from '../src/utils/auctionStats.ts'

function bids(...teamIds: string[]): Bid[] {
  return teamIds.map((teamId, i) => ({ teamId, amount: 50 + i * 10, at: `t${i}` }))
}

function sale(playerId: string, teamId: string, price: number, fields: Partial<Sale> = {}): Sale {
  return { playerId, teamId, price, round: 1, at: playerId, ...fields }
}

function team(id: string): Team {
  return { id, name: `Team ${id}`, colour: '#ffffff' }
}

function standing(id: string, sales: Sale[], budget = 1000): TeamStanding {
  const purchases = sales.filter((s) => s.teamId === id)
  const spent = purchases.reduce((sum, s) => sum + s.price, 0)
  return {
    team: team(id),
    captain: undefined,
    purchases,
    spent,
    remaining: budget - spent,
    squadSize: purchases.length,
    room: 5,
    full: false,
    neededForMinimum: 0,
  }
}

const players = new Map<string, Player>(
  ['p1', 'p2', 'p3', 'p4'].map((id) => [
    id,
    {
      id,
      name: `Player ${id}`,
      employeeId: id,
      role: 'Batter',
      battingStyle: 'Right-hand',
      bowlingStyle: 'Does not bowl',
      basePrice: null,
      setId: 'rest',
      isIconic: false,
    },
  ]),
)

describe('biddingWar', () => {
  it('needs four alternating bids between the same two teams', () => {
    assert.equal(biddingWar(bids('a', 'b', 'a')), null)
    assert.deepEqual(biddingWar(bids('a', 'b', 'a', 'b')), { teamIds: ['b', 'a'], bids: 4 })
  })

  it('counts only the trailing run', () => {
    assert.deepEqual(biddingWar(bids('c', 'a', 'b', 'a', 'b', 'a')), {
      teamIds: ['a', 'b'],
      bids: 5,
    })
    assert.equal(biddingWar(bids('a', 'b', 'a', 'c')), null)
  })
})

describe('saleBadges', () => {
  it('flags a record, a multiple of base and a long contest', () => {
    const earlier = [sale('p1', 'a', 120)]
    assert.deepEqual(saleBadges(sale('p2', 'b', 150, { bidCount: 7 }), earlier, 50), [
      'Record buy',
      '3x base price',
      '7 bids',
    ])
  })

  it('ignores players placed by draw when finding the record', () => {
    const earlier = [sale('p1', 'a', 500, { allocated: true })]
    assert.equal(recordPrice(earlier), null)
    assert.deepEqual(saleBadges(sale('p2', 'b', 50), earlier, 50), ['First sale', 'At base price'])
  })
})

describe('formatMultiple', () => {
  it('drops a zero decimal', () => {
    assert.equal(formatMultiple(150, 50), '3x')
    assert.equal(formatMultiple(120, 50), '2.4x')
  })
})

describe('auctionAwards', () => {
  const base = (id: string) => (id === 'p3' ? 100 : 50)

  it('honours each sale once and names the teams', () => {
    const sales = [
      sale('p1', 'a', 300, { bidCount: 9 }),
      sale('p2', 'b', 160, { bidCount: 6 }),
      sale('p3', 'b', 100, { bidCount: 1 }),
      sale('p4', 'a', 50, { allocated: true }),
    ]
    const awards = auctionAwards(sales, [standing('a', sales), standing('b', sales)], players, base, 1000)
    assert.deepEqual(
      awards.map((award) => [award.id, award.winner]),
      [
        ['top-buy', 'Player p1'],
        ['premium', 'Player p2'],
        ['steal', 'Player p3'],
        ['spender', 'Team a'],
        ['saver', 'Team b'],
      ],
    )
    // p1 and p2 have already won, so "most contested" has nobody left with two bids.
    assert.equal(awards.find((award) => award.id === 'steal')?.detail, '100 points, at base price · Team b')
  })

  it('has no sale awards before anything is sold', () => {
    assert.deepEqual(auctionAwards([], [standing('a', [])], players, base, 1000), [])
  })
})

describe('tickerItems', () => {
  it('leads with the most expensive buy and ends with what is left', () => {
    const sales = [sale('p1', 'a', 80), sale('p2', 'b', 200)]
    const items = tickerItems({
      sales,
      standings: [standing('a', sales), standing('b', sales)],
      players,
      teams: new Map([team('a'), team('b')].map((t) => [t.id, t])),
      basePriceOf: () => 50,
      playersLeft: 12,
    })
    assert.equal(items[0].text, 'Player p2 · 200 to Team b')
    assert.equal(items.find((item) => item.label === 'Above base price')?.text, '2 of 2 sales')
    assert.equal(items.at(-1)?.text, '12 players')
  })
})
