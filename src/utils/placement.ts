export interface SquadOpening {
  // Places left before the maximum squad.
  room: number
  // Players still needed to reach the minimum squad.
  need: number
  // Points left to pay with.
  budget: number
}

// Past this many tries the search gives up and answers undefined, so a setup too large to
// check falls back to the plain reserve rule instead of freezing the auction screen.
const SEARCH_LIMIT = 20_000

class SearchTooLarge extends Error {}

// Whether the players left can all still be sold at base price: each team takes at least its
// `need` and at most its `room` of them and pays no more than its `budget`. Every player must be
// sold (plan R4.9), so a bid is allowed only while this stays true. Players are grouped by base
// price, which keeps the search small: a tournament has a handful of distinct prices.
// Undefined means the search was too large to finish.
export function canPlaceAll(squads: SquadOpening[], prices: number[]): boolean | undefined {
  const values = [...new Set(prices)].sort((a, b) => b - a)
  const start = values.map((value) => prices.filter((price) => price === value).length)
  // Richest teams first, so the first mix tried (most expensive players first) usually works.
  const order = [...squads].sort((a, b) => b.budget - a.budget)
  const needFrom = order.map((_, i) => order.slice(i).reduce((sum, squad) => sum + squad.need, 0))
  const budgetFrom = order.map((_, i) => order.slice(i).reduce((sum, squad) => sum + squad.budget, 0))
  const failed = new Set<string>()
  let tries = 0

  function place(index: number, counts: number[]): boolean {
    const left = counts.reduce((sum, count) => sum + count, 0)
    if (index === order.length) return left === 0
    if (left < needFrom[index]) return false
    if (left === 0) return true
    // Every player left is paid for at base price, and no team can take more players than
    // its purse covers at the cheapest price left.
    const cost = counts.reduce((sum, count, i) => sum + count * values[i], 0)
    if (cost > budgetFrom[index]) return false
    const cheapest = values[counts.findLastIndex((count) => count > 0)]
    let canTake = 0
    for (let i = index; i < order.length; i++) {
      canTake += Math.min(order[i].room, Math.floor(order[i].budget / cheapest))
    }
    if (left > canTake) return false
    const dearest = values[counts.findIndex((count) => count > 0)]
    if (!order.slice(index).some((squad) => squad.room > 0 && squad.budget >= dearest)) return false
    const key = `${index}:${counts.join(',')}`
    if (failed.has(key)) return false

    const squad = order[index]
    const take = values.map(() => 0)
    // Tries every mix of prices this team could still take, most expensive first.
    function choose(group: number, taken: number, spent: number): boolean {
      if (group === values.length) {
        if (++tries > SEARCH_LIMIT) throw new SearchTooLarge()
        return taken >= squad.need && place(index + 1, counts.map((count, i) => count - take[i]))
      }
      const most = Math.min(
        counts[group],
        squad.room - taken,
        Math.floor(Math.max(0, squad.budget - spent) / values[group]),
      )
      for (let n = most; n >= 0; n--) {
        take[group] = n
        if (choose(group + 1, taken + n, spent + n * values[group])) return true
      }
      take[group] = 0
      return false
    }

    if (choose(0, 0, 0)) return true
    failed.add(key)
    return false
  }

  try {
    return place(0, start)
  } catch (error) {
    if (error instanceof SearchTooLarge) return undefined
    throw error
  }
}
