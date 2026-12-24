import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  DEFAULT_SETTINGS,
  DEFAULT_SET_NAMES,
  ROLE_SET_NAMES,
  TEAM_COLOURS,
  TEAM_NAMES,
} from '../config/defaults.ts'
import type {
  Player,
  PlayerInput,
  PlayerRole,
  PlayerSet,
  Team,
  TournamentSettings,
} from '../types/tournament.ts'
import { newId } from '../utils/id.ts'

interface SetupState {
  settings: TournamentSettings
  teams: Team[]
  sets: PlayerSet[]
  players: Player[]
  updateSettings: (patch: Partial<TournamentSettings>) => void
  updateTeam: (id: string, patch: Partial<Omit<Team, 'id'>>) => void
  addPlayer: (input: PlayerInput) => void
  updatePlayer: (id: string, patch: Partial<PlayerInput>) => void
  removePlayer: (id: string) => void
  replacePlayers: (inputs: PlayerInput[]) => void
  addSet: (name: string) => void
  updateSet: (id: string, patch: Partial<Omit<PlayerSet, 'id'>>) => void
  removeSet: (id: string) => void
  moveSet: (id: string, offset: -1 | 1) => void
}

function createDefaultSets(): PlayerSet[] {
  return DEFAULT_SET_NAMES.map((name) => ({ id: newId(), name, basePrice: null }))
}

// The set a player of this role starts in, if a set with the matching name exists.
export function setForRole(sets: PlayerSet[], role: PlayerRole): PlayerSet | undefined {
  const name = ROLE_SET_NAMES[role].toLowerCase()
  return sets.find((candidate) => candidate.name.trim().toLowerCase() === name)
}

function defaultTeamName(position: number): string {
  return TEAM_NAMES[position] ?? `Team ${position + 1}`
}

// Grows or shrinks the team list to `count`, keeping the teams already set up.
function resizeTeams(teams: Team[], count: number): Team[] {
  if (teams.length >= count) return teams.slice(0, count)
  const added = Array.from({ length: count - teams.length }, (_, i) => {
    const position = teams.length + i
    return {
      id: newId(),
      name: defaultTeamName(position),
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
      sets: createDefaultSets(),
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

      addSet: (name) =>
        set((state) => ({ sets: [...state.sets, { id: newId(), name, basePrice: null }] })),

      updateSet: (id, patch) =>
        set((state) => ({
          sets: state.sets.map((item) => (item.id === id ? { ...item, ...patch } : item)),
        })),

      // Players in a removed set stay on the list without a set, and setup flags them.
      removeSet: (id) =>
        set((state) => ({
          sets: state.sets.filter((item) => item.id !== id),
          players: state.players.map((player) =>
            player.setId === id ? { ...player, setId: null } : player,
          ),
        })),

      moveSet: (id, offset) =>
        set((state) => {
          const from = state.sets.findIndex((item) => item.id === id)
          const to = from + offset
          if (from < 0 || to < 0 || to >= state.sets.length) return state
          const sets = [...state.sets]
          ;[sets[from], sets[to]] = [sets[to], sets[from]]
          return { sets }
        }),
    }),
    {
      name: 'npl-auction:setup',
      version: 5,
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
        if (version < 4) {
          // v4 adds player sets; existing players join the set for their role.
          const withSets = state as unknown as { sets: PlayerSet[]; players: Player[] }
          withSets.sets = createDefaultSets()
          withSets.players = (withSets.players ?? []).map((player) => ({
            ...player,
            setId: player.isIconic ? null : (setForRole(withSets.sets, player.role)?.id ?? null),
          }))
        }
        if (version < 5) {
          // v5 replaces the placeholder "Team 1", "Team 2" names; renamed teams are kept.
          const withTeams = state as unknown as { teams: Team[] }
          withTeams.teams = (withTeams.teams ?? []).map((team, position) =>
            team.name === `Team ${position + 1}`
              ? { ...team, name: defaultTeamName(position) }
              : team,
          )
        }
        return state as unknown as SetupState
      },
    },
  ),
)
