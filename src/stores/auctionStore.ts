import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Player, Team } from '../types/tournament.ts'
import { newId } from '../utils/id.ts'

// Auction-day progress, kept apart from setup so resetting the auction never touches
// teams or players (plan R6.5).
export interface CaptainPick {
  teamId: string
  playerId: string
  drawnAt: string
}

export interface Bid {
  teamId: string
  amount: number
  at: string
}

export interface Sale {
  playerId: string
  teamId: string
  price: number
  round: number
  // True when the player was placed by draw after a round with no bids (plan Q1).
  allocated?: boolean
  // Bids placed before the hammer; missing on sales saved before it was recorded.
  bidCount?: number
  at: string
}

export type LogKind =
  | 'start'
  | 'bid'
  | 'sold'
  | 'unsold'
  | 'skip'
  | 'pick'
  | 'round'
  | 'allocated'
  | 'undo'

export interface LogEntry {
  id: string
  at: string
  kind: LogKind
  playerId?: string
  teamId?: string
  amount?: number
  count?: number
  round?: number
  note?: string
}

export interface AuctionProgress {
  started: boolean
  round: number
  // Players still to come up this round; queue[0] is the player on the block.
  queue: string[]
  // Bids on the player on the block, oldest first.
  bids: Bid[]
  sales: Sale[]
  // Players passed in the current round; they come back next round until sold.
  unsold: string[]
}

const EMPTY_PROGRESS: AuctionProgress = {
  started: false,
  round: 1,
  queue: [],
  bids: [],
  sales: [],
  unsold: [],
}

const UNDO_LIMIT = 100

interface UndoStep {
  progress: AuctionProgress
  label: string
}

export interface Allocation {
  playerId: string
  teamId: string
  price: number
}

interface AuctionState {
  captainPicks: CaptainPick[]
  progress: AuctionProgress
  undoStack: UndoStep[]
  log: LogEntry[]
  addCaptainPick: (teamId: string, playerId: string) => void
  resetCaptainDraw: () => void
  startAuction: (order: string[]) => void
  placeBid: (teamId: string, amount: number) => void
  sell: () => void
  markUnsold: () => void
  // Moves the player on the block to just after queue[lastOfSet], the last player of the same set.
  skip: (lastOfSet: number) => void
  startNextRound: (order: string[]) => void
  allocateByDraw: (assignments: Allocation[]) => void
  undo: () => void
  resetAuction: () => void
}

function now(): string {
  return new Date().toISOString()
}

function entry(kind: LogKind, fields: Omit<LogEntry, 'id' | 'at' | 'kind'> = {}): LogEntry {
  return { id: newId(), at: now(), kind, ...fields }
}

export const useAuctionStore = create<AuctionState>()(
  persist(
    (set, get) => {
      // Every auction action saves the previous progress first, so Undo can restore it
      // exactly, budgets and squads included (plan R4.6, Q12).
      function commit(label: string, next: AuctionProgress, logged: LogEntry | LogEntry[]) {
        const { progress, undoStack, log } = get()
        set({
          progress: next,
          undoStack: [...undoStack, { progress, label }].slice(-UNDO_LIMIT),
          log: [...log, ...(Array.isArray(logged) ? logged : [logged])],
        })
      }

      return {
        captainPicks: [],
        progress: EMPTY_PROGRESS,
        undoStack: [],
        log: [],

        // Each team and each captain can be picked once (plan R3.3).
        addCaptainPick: (teamId, playerId) =>
          set((state) =>
            state.captainPicks.some((pick) => pick.teamId === teamId || pick.playerId === playerId)
              ? state
              : {
                  captainPicks: [...state.captainPicks, { teamId, playerId, drawnAt: now() }],
                },
          ),

        // Locked once bidding starts: squads are already built around these captains.
        resetCaptainDraw: () =>
          set((state) => (state.progress.started ? state : { captainPicks: [] })),

        startAuction: (order) => {
          if (get().progress.started) return
          commit(
            'start of the auction',
            { ...EMPTY_PROGRESS, started: true, queue: order },
            entry('start', { count: order.length }),
          )
        },

        placeBid: (teamId, amount) => {
          const { progress } = get()
          const playerId = progress.queue[0]
          const highest = progress.bids.at(-1)
          if (!playerId || (highest && amount <= highest.amount)) return
          commit(
            `bid of ${amount}`,
            { ...progress, bids: [...progress.bids, { teamId, amount, at: now() }] },
            entry('bid', { playerId, teamId, amount }),
          )
        },

        sell: () => {
          const { progress } = get()
          const [playerId, ...rest] = progress.queue
          const winning = progress.bids.at(-1)
          if (!playerId || !winning) return
          commit(
            'sale',
            {
              ...progress,
              queue: rest,
              bids: [],
              sales: [
                ...progress.sales,
                {
                  playerId,
                  teamId: winning.teamId,
                  price: winning.amount,
                  round: progress.round,
                  bidCount: progress.bids.length,
                  at: now(),
                },
              ],
            },
            entry('sold', { playerId, teamId: winning.teamId, amount: winning.amount }),
          )
        },

        markUnsold: () => {
          const { progress } = get()
          const [playerId, ...rest] = progress.queue
          if (!playerId || progress.bids.length > 0) return
          commit(
            'unsold',
            { ...progress, queue: rest, unsold: [...progress.unsold, playerId] },
            entry('unsold', { playerId }),
          )
        },

        // Players stay in set order, so a skipped player goes to the end of their own set.
        skip: (lastOfSet) => {
          const { progress } = get()
          const [playerId, ...rest] = progress.queue
          if (!playerId || progress.bids.length > 0) return
          if (lastOfSet < 1 || lastOfSet >= progress.queue.length) return
          const queue = [...rest.slice(0, lastOfSet), playerId, ...rest.slice(lastOfSet)]
          commit('skip', { ...progress, queue }, entry('skip', { playerId }))
        },

        // Unsold players come back round after round until every one is sold.
        startNextRound: (order) => {
          const { progress } = get()
          if (progress.queue.length > 0 || order.length === 0) return
          const round = progress.round + 1
          commit(
            `start of round ${round}`,
            { ...progress, round, queue: order, bids: [], unsold: [] },
            entry('round', { count: order.length, round }),
          )
        },

        // After a round with no sales: place the remaining players by draw at base price.
        allocateByDraw: (assignments) => {
          const { progress } = get()
          if (progress.queue.length > 0 || assignments.length === 0) return
          const placed = new Set(assignments.map((item) => item.playerId))
          commit(
            'allocation by draw',
            {
              ...progress,
              unsold: progress.unsold.filter((id) => !placed.has(id)),
              sales: [
                ...progress.sales,
                ...assignments.map((item) => ({
                  ...item,
                  round: progress.round,
                  allocated: true,
                  at: now(),
                })),
              ],
            },
            assignments.map((item) => entry('allocated', { ...item, amount: item.price })),
          )
        },

        undo: () => {
          const { undoStack, log } = get()
          const last = undoStack.at(-1)
          if (!last) return
          set({
            progress: last.progress,
            undoStack: undoStack.slice(0, -1),
            log: [...log, entry('undo', { note: last.label })],
          })
        },

        // Clears bidding progress only; setup and the captain draw stay as they are.
        resetAuction: () => set({ progress: EMPTY_PROGRESS, undoStack: [], log: [] }),
      }
    },
    {
      name: 'npl-auction:auction',
      version: 3,
      migrate: (persisted, version) => {
        const state = persisted as Record<string, unknown>
        // v2 adds bidding progress next to the captain picks.
        if (version < 2) return { ...state, progress: EMPTY_PROGRESS, undoStack: [], log: [] }
        // v3 drops the "finished" flag: the auction ends only when every player is sold.
        const { finished: _finished, ...progress } = state.progress as Record<string, unknown>
        return { ...state, progress }
      },
    },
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
