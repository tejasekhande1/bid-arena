import { BOWLING_STYLES } from '../../config/defaults.ts'
import { setForRole } from '../../stores/setupStore.ts'
import type { PlayerInput, PlayerRole, PlayerSet } from '../../types/tournament.ts'

const ROLE_CYCLE: PlayerRole[] = [
  'Batter',
  'Bowler',
  'All-rounder',
  'Batter',
  'Bowler',
  'Wicket-keeper',
  'All-rounder',
]

const BASE_PRICE_CYCLE = [100, 75, 50, 50]
const MARQUEE_COUNT = 4

// Test data for rehearsing the auction (plan section 9). The first players are iconic,
// the next few go into the first set (Marquee by default), the rest into their role's set.
export function createSamplePlayers(
  count: number,
  iconicCount: number,
  sets: PlayerSet[],
): PlayerInput[] {
  return Array.from({ length: count }, (_, i) => {
    const role = ROLE_CYCLE[i % ROLE_CYCLE.length]
    const bowls = role === 'Bowler' || role === 'All-rounder'
    const isIconic = i < iconicCount
    const isMarquee = !isIconic && i < iconicCount + MARQUEE_COUNT
    const set = isMarquee ? sets[0] : (setForRole(sets, role) ?? sets[0])
    return {
      name: `Test Player ${String(i + 1).padStart(2, '0')}`,
      employeeId: `EMP${101 + i}`,
      role,
      battingStyle: i % 3 === 0 ? 'Left-hand' : 'Right-hand',
      bowlingStyle: bowls ? BOWLING_STYLES[1 + (i % (BOWLING_STYLES.length - 1))] : 'Does not bowl',
      basePrice: isIconic ? null : BASE_PRICE_CYCLE[i % BASE_PRICE_CYCLE.length],
      setId: isIconic ? null : (set?.id ?? null),
      isIconic,
    }
  })
}
