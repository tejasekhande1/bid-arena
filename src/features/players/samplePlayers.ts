import { BOWLING_STYLES } from '../../config/defaults.ts'
import type { PlayerInput, PlayerRole } from '../../types/tournament.ts'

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

// Test data for rehearsing the auction (plan section 9). The first players are iconic.
export function createSamplePlayers(count: number, iconicCount: number): PlayerInput[] {
  return Array.from({ length: count }, (_, i) => {
    const role = ROLE_CYCLE[i % ROLE_CYCLE.length]
    const bowls = role === 'Bowler' || role === 'All-rounder'
    const isIconic = i < iconicCount
    return {
      name: `Test Player ${String(i + 1).padStart(2, '0')}`,
      employeeId: `EMP${101 + i}`,
      role,
      battingStyle: i % 3 === 0 ? 'Left-hand' : 'Right-hand',
      bowlingStyle: bowls ? BOWLING_STYLES[1 + (i % (BOWLING_STYLES.length - 1))] : 'Does not bowl',
      basePrice: isIconic ? null : BASE_PRICE_CYCLE[i % BASE_PRICE_CYCLE.length],
      isIconic,
    }
  })
}
