import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { DEFAULT_SETTINGS, TEAM_COLOURS } from '../config/defaults.ts'
import type { Player, PlayerInput, Team, TournamentSettings } from '../types/tournament.ts'
import { newId } from '../utils/id.ts'

interface SetupState {
  settings: TournamentSettings
  teams: Team[]
  players: Player[]
  updateSettings: (patch: Partial<TournamentSettings>) => void
  updateTeam: (id: string, patch: Partial<Omit<Team, 'id'>>) => void
  addPlayer: (input: PlayerInput) => void
  updatePlayer: (id: string, patch: Partial<PlayerInput>) => void
  removePlayer: (id: string) => void
  replacePlayers: (inputs: PlayerInput[]) => void
}

// Grows or shrinks the team list to `count`, keeping the teams already set up.
function resizeTeams(teams: Team[], count: number): Team[] {
  if (teams.length >= count) return teams.slice(0, count)
  const added = Array.from({ length: count - teams.length }, (_, i) => {
    const position = teams.length + i
    return {
      id: newId(),
      name: `Team ${position + 1}`,
      colour: TEAM_COLOURS[position % TEAM_COLOURS.length],
    }
  })
  return [...teams, ...added]
}

export const useSetupStore = create<SetupState>()(
  persist(
    (set) => ({
      settings: DEFAULT_SETTINGS,
      teams: resizeTeams([], DEFAULT_SETTINGS.teamCount),
      players: [],

      updateSettings: (patch) =>
        set((state) => {
          const settings = { ...state.settings, ...patch }
          return { settings, teams: resizeTeams(state.teams, settings.teamCount) }
        }),

      updateTeam: (id, patch) =>
        set((state) => ({
          teams: state.teams.map((team) => (team.id === id ? { ...team, ...patch } : team)),
        })),

      addPlayer: (input) =>
        set((state) => ({ players: [...state.players, { ...input, id: newId() }] })),

      updatePlayer: (id, patch) =>
        set((state) => ({
          players: state.players.map((player) =>
            player.id === id ? { ...player, ...patch } : player,
          ),
        })),

      removePlayer: (id) =>
        set((state) => ({ players: state.players.filter((player) => player.id !== id) })),

      replacePlayers: (inputs) =>
        set({ players: inputs.map((input) => ({ ...input, id: newId() })) }),
    }),
    {
      name: 'npl-auction:setup',
      version: 3,
      // Earlier versions stored a fixed squadSize (v1) or buys per team (v2);
      // v3 stores the squad size range with the captain included.
      migrate: (persisted, version) => {
        const state = persisted as { settings: Record<string, unknown> }
        if (version < 3) {
          const {
            squadSize: _squadSize,
            minPurchases: _minPurchases,
            maxPurchases: _maxPurchases,
            ...settings
          } = state.settings
          state.settings = {
            ...settings,
            minSquadSize: DEFAULT_SETTINGS.minSquadSize,
            maxSquadSize: DEFAULT_SETTINGS.maxSquadSize,
          }
        }
        return state as unknown as SetupState
      },
    },
  ),
)
