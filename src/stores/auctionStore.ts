import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Player, Team } from '../types/tournament.ts'

// Auction-day progress, kept apart from setup so resetting the auction never touches
// teams or players (plan R6.5).
export interface CaptainPick {
  teamId: string
  playerId: string
  drawnAt: string
}

interface AuctionState {
  captainPicks: CaptainPick[]
  addCaptainPick: (teamId: string, playerId: string) => void
  resetCaptainDraw: () => void
}

export const useAuctionStore = create<AuctionState>()(
  persist(
    (set) => ({
      captainPicks: [],

      // Each team and each captain can be picked once (plan R3.3).
      addCaptainPick: (teamId, playerId) =>
        set((state) =>
          state.captainPicks.some((pick) => pick.teamId === teamId || pick.playerId === playerId)
            ? state
            : {
                captainPicks: [
                  ...state.captainPicks,
                  { teamId, playerId, drawnAt: new Date().toISOString() },
                ],
              },
        ),

      resetCaptainDraw: () => set({ captainPicks: [] }),
    }),
    { name: 'npl-auction:auction', version: 1 },
  ),
)

// Picks whose team or captain was changed in setup after the draw are ignored.
export function validCaptainPicks(
  picks: CaptainPick[],
  teams: Team[],
  players: Player[],
): CaptainPick[] {
  const teamIds = new Set(teams.map((team) => team.id))
  const iconicIds = new Set(players.filter((player) => player.isIconic).map((player) => player.id))
  return picks.filter((pick) => teamIds.has(pick.teamId) && iconicIds.has(pick.playerId))
}
